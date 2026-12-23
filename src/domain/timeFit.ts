/**
 * "I've Got Time" — given a number of free minutes, who should you call?
 * Pure and deterministic given (ctx, minutes, rng). See ARCHITECTURE.md § "I've Got Time".
 */
import { Interaction, Person } from './types';
import { buildStates, Ctx, PersonState, RNG, selectable } from './recommend';
import { DAY, localHourIn, localTimeLabel, minutesLabel } from './time';
import { shortReminder } from './starters';

export interface DurationEstimate {
  minutes: number;
  /** learned = from this person's confirmed call lengths; set = the user's own guess; typical = app default. */
  basis: 'learned' | 'set' | 'typical';
  samples: number;
}

const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const median = (xs: number[]) => {
  const s = xs.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Typical conversation length. Starts from a prior (the user's guess, or a default that grows with the gap
 * since you last spoke) and shifts toward the median of user-confirmed durations as they accumulate:
 * estimate = (n·median + 2·prior) / (n + 2). After ~5 logged calls the learned value dominates.
 */
export function estimateDuration(person: Person, interactions: Interaction[], daysSince: number | null): DurationEstimate {
  const samples = interactions
    .filter((i) => i.personId === person.id && (i.outcome === 'talked' || i.outcome === 'in_person') && !!i.durationMin && i.durationMin > 0)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8)
    .map((i) => i.durationMin as number);
  const prior = person.typicalMinutes ?? (daysSince === null ? 20 : daysSince > 365 ? 30 : daysSince > 90 ? 25 : daysSince > 21 ? 20 : 15);
  if (!samples.length) return { minutes: round5(prior), basis: person.typicalMinutes ? 'set' : 'typical', samples: 0 };
  const n = samples.length;
  return { minutes: round5((n * median(samples) + 2 * prior) / (n + 2)), basis: 'learned', samples: n };
}

export interface TimeRec {
  state: PersonState;
  person: Person;
  estMin: number;
  basis: DurationEstimate['basis'];
  /** 'text' when a call won't fit the window or it's a bad hour for them. */
  via: 'call' | 'text';
  score: number;
  /** Short human reasons, most important first. Built only from stored facts. */
  reasons: string[];
  reminder: string | null;
}

const TEXT_MIN = 5;
const PRIORITY = { high: 1.5, normal: 1, low: 0.7 } as const;
const PART_HOURS = { morning: [8, 12], afternoon: [12, 17], evening: [17, 21.5] } as const;

function weekday(d: Date) {
  return d.toLocaleDateString(undefined, { weekday: 'long' });
}

export function recommendForTime(ctx: Ctx, availableMin: number, opts: { excludeIds?: string[]; rng?: RNG; jitter?: number } = {}): TimeRec[] {
  const exclude = new Set(opts.excludeIds ?? []);
  const rng = opts.rng ?? Math.random;
  const recs: TimeRec[] = [];
  for (const s of buildStates(ctx)) {
    if (!selectable(s) || exclude.has(s.person.id)) continue;
    const p = s.person;
    const est = estimateDuration(p, ctx.interactions, s.daysSince);
    const reasons: string[] = [];
    let score = 1;
    let via: 'call' | 'text' = p.preferredMethod === 'text' ? 'text' : 'call';

    // 1. Is now a reasonable hour where they are?
    const hour = localHourIn(ctx.now, p.timeZone);
    if (hour < 8 || hour >= 21.5) {
      via = 'text';
      score *= 0.45;
      const label = localTimeLabel(ctx.now, p.timeZone);
      reasons.push(label && p.timeZone ? `It's ${label} for ${p.firstName} — a text is kinder` : 'Late for a call — a text works');
    } else if (p.availability?.length) {
      const free = p.availability.some((part) => hour >= PART_HOURS[part][0] && hour < PART_HOURS[part][1]);
      score *= free ? 1.25 : 0.6;
      if (free) reasons.push(`Usually free ${p.availability.length === 3 ? 'around now' : `in the ${p.availability.find((part) => hour >= PART_HOURS[part][0] && hour < PART_HOURS[part][1])}`}`);
    }

    // 2. Does a real conversation fit?
    if (via === 'call') {
      if (est.minutes <= availableMin) {
        const fill = est.minutes / availableMin;
        if (availableMin <= 60 && fill >= 0.5) {
          score *= 1.2;
        }
      } else if (est.minutes <= availableMin * 1.25 && availableMin >= 10) {
        score *= 0.7;
        reasons.push('Might run a little over');
      } else {
        via = 'text';
        score *= 0.6;
        reasons.push(`Calls with ${p.firstName} run about ${minutesLabel(est.minutes)} — send a quick text now`);
      }
    }

    // 3. How overdue, relative to how often you want to talk to *them*.
    score *= Math.pow(Math.min(Math.max(s.ratio, 0.15), 4), 1.2) * PRIORITY[p.priority];
    if (s.daysSince === null) reasons.push("You haven't logged a conversation yet");
    else if (s.due) reasons.push(`It's been ${s.daysSince} days`);

    // 4. Life events.
    if (s.event) {
      score *= 1.7;
    }
    if (s.birthdayInDays !== null && s.birthdayInDays <= 3) score *= 1.5;

    // 5. Earlier attempts that didn't connect.
    if (s.lastAttemptAt) {
      const ago = (ctx.now.getTime() - s.lastAttemptAt.getTime()) / DAY;
      if (ago < 0.25) {
        score *= 0.25;
        reasons.push('You tried earlier today');
      } else if (ago <= 14) {
        score *= 1.4;
        reasons.push(`You tried ${ago < 7 ? weekday(s.lastAttemptAt) : 'last week'} and didn't connect`);
      }
    }

    if (opts.jitter) score *= 1 + (rng() - 0.5) * 2 * opts.jitter;
    recs.push({
      state: s,
      person: p,
      estMin: via === 'text' ? TEXT_MIN : est.minutes,
      basis: est.basis,
      via,
      score,
      reasons,
      reminder: shortReminder(s, ctx.now),
    });
  }
  return recs.sort((a, b) => b.score - a.score);
}

export interface Queue {
  items: TimeRec[];
  plannedMin: number;
  /** Ranked people who didn't make the queue, for Replace. */
  bench: TimeRec[];
}

export const MAX_QUEUE = 6;

/**
 * Fill the window greedily by score. `keepIds` (the user's current order) are honoured first so reordering,
 * skipping and replacing survive a recalculation; anything that no longer fits falls back to the bench.
 * Calls are preferred to texts: a text only enters the queue when nothing callable is left.
 */
export function buildQueue(ctx: Ctx, availableMin: number, opts: { keepIds?: string[]; excludeIds?: string[]; rng?: RNG; jitter?: number } = {}): Queue {
  if (availableMin <= 0) return { items: [], plannedMin: 0, bench: [] };
  const ranked = recommendForTime(ctx, availableMin, opts);
  const byId = new Map(ranked.map((r) => [r.person.id, r]));
  const kept = (opts.keepIds ?? []).map((id) => byId.get(id)).filter((r): r is TimeRec => !!r);
  const keptSet = new Set(kept.map((r) => r.person.id));
  const rest = ranked.filter((r) => !keptSet.has(r.person.id));
  const ordered = [...kept, ...rest.filter((r) => r.via === 'call'), ...rest.filter((r) => r.via === 'text')];
  const items: TimeRec[] = [];
  const bench: TimeRec[] = [];
  let used = 0;
  for (const r of ordered) {
    const firstOverflowOk = items.length === 0 && r.estMin <= availableMin * 1.25;
    const textOnlyWhenNeeded = r.via === 'call' || keptSet.has(r.person.id) || items.every((i) => i.via === 'text');
    if (items.length < MAX_QUEUE && textOnlyWhenNeeded && (used + r.estMin <= availableMin || firstOverflowOk)) {
      items.push(r);
      used += r.estMin;
    } else bench.push(r);
  }
  bench.sort((a, b) => b.score - a.score);
  return { items, plannedMin: used, bench };
}

/** Minutes left in a session by the wall clock. Never negative; never used to interrupt anyone. */
export function remainingMinutes(totalMin: number, startedAt: Date, now: Date): number {
  return Math.max(0, Math.round(totalMin - (now.getTime() - startedAt.getTime()) / 60_000));
}
