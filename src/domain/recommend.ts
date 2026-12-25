/**
 * Recommendation engine. Pure functions: every input (clock, RNG, data) is passed in so it is fully testable.
 * See ARCHITECTURE.md § "Selection algorithm" for the weighting rationale.
 */
import { ATTEMPTS, Interaction, LastMethod, LifeEvent, MEANINGFUL, Person, SelectionMode } from './types';
import { DAY, daysBetween, nextBirthday } from './time';

export type RNG = () => number;

export interface Ctx {
  people: Person[];
  interactions: Interaction[];
  events: LifeEvent[];
  now: Date;
  /** Most-recent-first ids of people already recommended lately. */
  recentPickIds?: string[];
}

export interface PersonState {
  person: Person;
  /** Null when we genuinely don't know. We never make a date up. */
  lastContactAt: Date | null;
  approx: boolean;
  /** How the last contact happened, when known (from the log, or what the user told us). */
  lastMethod: LastMethod | null;
  daysSince: number | null;
  /** daysSince / cadence. Unknown history counts as UNKNOWN_RATIO. */
  ratio: number;
  due: boolean;
  snoozed: boolean;
  /** Most recent unanswered attempt made after the last real contact. */
  lastAttemptAt: Date | null;
  lastNote: Interaction | null;
  /** Nearest open life event within the follow-up window (-7..+7 days). */
  event: LifeEvent | null;
  birthdayInDays: number | null;
}

export const UNKNOWN_RATIO = 1.5;
export const RATIO_CAP = 5;
export const FOLLOWUP_BEFORE = 7;
export const FOLLOWUP_AFTER = 7;
const PRIORITY_WEIGHT = { high: 1.6, normal: 1, low: 0.6 } as const;

export function buildStates(ctx: Ctx): PersonState[] {
  const byPerson = new Map<string, Interaction[]>();
  for (const i of ctx.interactions) {
    const list = byPerson.get(i.personId);
    if (list) list.push(i);
    else byPerson.set(i.personId, [i]);
  }
  return ctx.people.map((person) => {
    const list = (byPerson.get(person.id) ?? []).slice().sort((a, b) => b.at.localeCompare(a.at));
    const lastMeaningful = list.find((i) => MEANINGFUL.includes(i.outcome));
    const baseline = person.lastContactAt ? new Date(person.lastContactAt) : null;
    const logged = lastMeaningful ? new Date(lastMeaningful.at) : null;
    let lastContactAt: Date | null = null;
    let approx = false;
    let lastMethod: LastMethod | null = null;
    if (logged && (!baseline || logged >= baseline)) {
      lastContactAt = logged;
      lastMethod = lastMeaningful!.outcome === 'message' ? 'text' : lastMeaningful!.outcome === 'in_person' ? 'in_person' : 'call';
    } else if (baseline) {
      lastContactAt = baseline;
      approx = !!person.lastContactApprox;
      lastMethod = person.lastContactMethod ?? null;
    }
    const daysSince = lastContactAt ? Math.max(0, daysBetween(lastContactAt, ctx.now)) : null;
    const ratio = daysSince === null ? UNKNOWN_RATIO : daysSince / Math.max(1, person.cadenceDays);
    const attempt = list.find((i) => ATTEMPTS.includes(i.outcome) && (!lastContactAt || new Date(i.at) > lastContactAt));
    const events = ctx.events
      .filter((e) => e.personId === person.id && !e.done)
      .map((e) => ({ e, d: daysBetween(ctx.now, new Date(e.date)) }))
      .filter((x) => x.d >= -FOLLOWUP_AFTER && x.d <= FOLLOWUP_BEFORE)
      .sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
    const bday = nextBirthday(person.birthday, ctx.now);
    return {
      person,
      lastContactAt,
      approx,
      lastMethod,
      daysSince,
      ratio,
      due: daysSince === null || daysSince >= person.cadenceDays,
      snoozed: !!person.snoozedUntil && new Date(person.snoozedUntil) > ctx.now,
      lastAttemptAt: attempt ? new Date(attempt.at) : null,
      lastNote: list.find((i) => MEANINGFUL.includes(i.outcome) && !!i.note) ?? null,
      event: events[0]?.e ?? null,
      birthdayInDays: bday ? daysBetween(ctx.now, bday) : null,
    };
  });
}

/** Someone you spoke to in the last day or two is never suggested, even "early". */
export function recentlyContacted(s: PersonState): boolean {
  return s.daysSince !== null && s.daysSince < Math.min(2, s.person.cadenceDays / 2);
}
export const selectable = (s: PersonState) => s.person.status === 'active' && !s.snoozed && !recentlyContacted(s);

/** Smart-random weight. Exposed for tests and for the docs. */
export function smartWeight(s: PersonState, recentPickIds: string[] = []): number {
  const urgency = Math.pow(Math.min(Math.max(s.ratio, 0.05), RATIO_CAP), 1.5);
  const recentIdx = recentPickIds.indexOf(s.person.id);
  const repeatPenalty = recentIdx === -1 ? 1 : recentIdx < 3 ? 0.15 : 0.5;
  const eventBoost = s.event ? 1.5 : 1;
  return urgency * PRIORITY_WEIGHT[s.person.priority] * repeatPenalty * eventBoost;
}

export function weightedPick<T>(items: T[], weight: (t: T) => number, rng: RNG): T | null {
  if (!items.length) return null;
  const ws = items.map((i) => Math.max(0, weight(i)));
  const total = ws.reduce((a, b) => a + b, 0);
  if (total <= 0) return items[Math.floor(rng() * items.length)] ?? null;
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

export type PickResult =
  | { state: PersonState; early: boolean; why: null }
  | { state: null; early: false; why: 'no_people' | 'all_resting' | 'none_due' };

export interface PickOpts {
  mode: SelectionMode;
  circleId?: string;
  rng?: RNG;
  /** Allow someone who isn't due yet (the "pick someone early" path, and Surprise Me). */
  allowEarly?: boolean;
  excludeIds?: string[];
}

export function pick(ctx: Ctx, opts: PickOpts): PickResult {
  const rng = opts.rng ?? Math.random;
  const states = buildStates(ctx);
  const active = states.filter((s) => s.person.status === 'active');
  if (!active.length) return { state: null, early: false, why: 'no_people' };
  let pool = active.filter(selectable);
  if (opts.mode === 'circle' && opts.circleId) pool = pool.filter((s) => s.person.circleId === opts.circleId);
  if (!pool.length) return { state: null, early: false, why: 'all_resting' };

  const exclude = new Set(opts.excludeIds ?? []);
  const fresh = pool.filter((s) => !exclude.has(s.person.id));
  // If the user has cycled through everyone, start over rather than dead-ending.
  const candidates = fresh.length ? fresh : pool;

  let due = candidates.filter((s) => s.due);
  let early = false;
  if (!due.length) {
    if (!opts.allowEarly) return { state: null, early: false, why: 'none_due' };
    due = candidates;
    early = true;
  }
  const recent = ctx.recentPickIds ?? [];
  let chosen: PersonState | null = null;
  switch (opts.mode) {
    case 'random':
    case 'circle':
      chosen = due[Math.floor(rng() * due.length)];
      break;
    case 'longest':
      chosen = due.slice().sort((a, b) => (b.daysSince ?? Infinity) - (a.daysSince ?? Infinity) || b.ratio - a.ratio)[0];
      break;
    case 'followup': {
      const withEvent = candidates.filter((s) => s.event);
      if (withEvent.length) {
        const dist = (s: PersonState) => Math.abs(new Date(s.event!.date).getTime() - ctx.now.getTime()) / DAY;
        chosen = withEvent.slice().sort((a, b) => dist(a) - dist(b))[0];
        early = !chosen.due;
        break;
      }
      chosen = weightedPick(due, (s) => smartWeight(s, recent), rng);
      break;
    }
    case 'smart':
    default:
      chosen = weightedPick(due, (s) => smartWeight(s, recent), rng);
  }
  return chosen ? { state: chosen, early, why: null } : { state: null, early: false, why: 'all_resting' };
}
