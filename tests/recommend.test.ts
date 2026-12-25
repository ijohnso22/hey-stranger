import { describe, expect, it } from 'vitest';
import { buildStates, pick, smartWeight } from '../src/domain/recommend';
import { addDays } from '../src/domain/time';
import { NOW, person, seeded, talk } from './helpers';

const ctx = (people: any[], interactions: any[] = [], events: any[] = []) => ({ people, interactions, events, now: NOW });

describe('eligibility', () => {
  it('no contacts', () => expect(pick(ctx([]), { mode: 'smart' }).why).toBe('no_people'));
  it('one contact, due', () => {
    const p = person();
    expect(pick(ctx([p]), { mode: 'smart' }).state?.person.id).toBe(p.id);
  });
  it('unknown last date is eligible and never given a fabricated date', () => {
    const p = person({ daysAgo: null });
    const r = pick(ctx([p]), { mode: 'longest' });
    expect(r.state?.lastContactAt).toBeNull();
    expect(r.state?.daysSince).toBeNull();
  });
  it('skips paused, archived and snoozed', () => {
    const a = person({ status: 'paused' }), b = person({ status: 'archived' });
    const c = person({ snoozedUntil: addDays(NOW, 2).toISOString() });
    expect(pick(ctx([a, b]), { mode: 'smart' }).why).toBe('no_people');
    expect(pick(ctx([c]), { mode: 'smart', allowEarly: true }).why).toBe('all_resting');
  });
  it('expired snooze is eligible again', () => {
    const c = person({ snoozedUntil: addDays(NOW, -1).toISOString() });
    expect(pick(ctx([c]), { mode: 'smart' }).state).not.toBeNull();
  });
  it('everyone recently contacted: none due, graceful early option', () => {
    const ps = [person({ daysAgo: 5 }), person({ daysAgo: 8 })];
    expect(pick(ctx(ps), { mode: 'smart' }).why).toBe('none_due');
    const early = pick(ctx(ps), { mode: 'smart', allowEarly: true });
    expect(early.state).not.toBeNull();
    expect(early.early).toBe(true);
  });
  it('never suggests someone you spoke to today, even early', () => {
    const p = person({ daysAgo: 100 });
    expect(pick(ctx([p], [talk(p, 0)]), { mode: 'smart', allowEarly: true }).why).toBe('all_resting');
  });
  it('a logged conversation overrides an older baseline; attempts do not reset the clock', () => {
    const p = person({ daysAgo: 200 });
    const [s] = buildStates(ctx([p], [talk(p, 40), talk(p, 3, { outcome: 'no_answer' })]));
    expect(s.daysSince).toBe(40);
    expect(s.lastAttemptAt).not.toBeNull();
  });
});

describe('modes', () => {
  it('longest picks the longest gap', () => {
    const a = person({ daysAgo: 50 }), b = person({ daysAgo: 400 }), c = person({ daysAgo: 90 });
    expect(pick(ctx([a, b, c]), { mode: 'longest' }).state?.person.id).toBe(b.id);
  });
  it('true random is roughly uniform', () => {
    const ps = [person({ daysAgo: 31 }), person({ daysAgo: 900 })];
    const rng = seeded(7);
    let first = 0;
    for (let i = 0; i < 2000; i++) if (pick(ctx(ps), { mode: 'random', rng }).state?.person.id === ps[0].id) first++;
    expect(first).toBeGreaterThan(900);
    expect(first).toBeLessThan(1100);
  });
  it('smart random favours the more overdue person but still picks others', () => {
    const mild = person({ daysAgo: 35 }), very = person({ daysAgo: 150 });
    const rng = seeded(3);
    let v = 0;
    for (let i = 0; i < 2000; i++) if (pick(ctx([mild, very]), { mode: 'smart', rng }).state?.person.id === very.id) v++;
    expect(v).toBeGreaterThan(1500);
    expect(v).toBeLessThan(2000);
  });
  it('overdue is relative to each person’s own cadence', () => {
    const mom = person({ cadenceDays: 7, daysAgo: 28 }), old = person({ cadenceDays: 180, daysAgo: 200 });
    const [a, b] = buildStates(ctx([mom, old]));
    expect(smartWeight(a)).toBeGreaterThan(smartWeight(b));
  });
  it('recently recommended people are heavily down-weighted', () => {
    const [s] = buildStates(ctx([person()]));
    expect(smartWeight(s, [s.person.id])).toBeCloseTo(smartWeight(s) * 0.15);
  });
  it('circle mode stays inside the circle', () => {
    const a = person({ circleId: 'fam' }), b = person({ circleId: 'work', daysAgo: 999 });
    for (let i = 0; i < 20; i++) expect(pick(ctx([a, b]), { mode: 'circle', circleId: 'fam' }).state?.person.id).toBe(a.id);
  });
  it('follow-up mode prefers someone with a life event this week', () => {
    const a = person({ daysAgo: 500 }), b = person({ daysAgo: 10 });
    const ev = { id: 'e', personId: b.id, title: 'Interview', date: addDays(NOW, -1).toISOString() };
    expect(pick(ctx([a, b], [], [ev]), { mode: 'followup' }).state?.person.id).toBe(b.id);
  });
  it('"someone else" excludes the current pick, then wraps around', () => {
    const a = person(), b = person();
    expect(pick(ctx([a, b]), { mode: 'smart', excludeIds: [a.id] }).state?.person.id).toBe(b.id);
    expect(pick(ctx([a]), { mode: 'smart', excludeIds: [a.id] }).state?.person.id).toBe(a.id);
  });
  it('handles hundreds of contacts', () => {
    const ps = Array.from({ length: 600 }, (_, i) => person({ daysAgo: i }));
    const t = Date.now();
    expect(pick(ctx(ps), { mode: 'smart' }).state).not.toBeNull();
    expect(Date.now() - t).toBeLessThan(200);
  });
});

describe('how you last connected', () => {
  it('uses what the user told us, until a logged conversation supersedes it', () => {
    const p = person({ daysAgo: 30, lastContactMethod: 'text' });
    expect(buildStates(ctx([p]))[0].lastMethod).toBe('text');
    expect(buildStates(ctx([p], [talk(p, 5, { outcome: 'in_person' })]))[0].lastMethod).toBe('in_person');
    expect(buildStates(ctx([person({ daysAgo: 30 })]))[0].lastMethod).toBeNull();
  });
});
