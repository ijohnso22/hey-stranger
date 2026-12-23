import { describe, expect, it } from 'vitest';
import { buildQueue, estimateDuration, recommendForTime, remainingMinutes } from '../src/domain/timeFit';
import { addDays } from '../src/domain/time';
import { NOW, person, talk } from './helpers';

const ctx = (people: any[], interactions: any[] = [], events: any[] = []) => ({ people, interactions, events, now: NOW });

describe('learned durations', () => {
  it('falls back to a default, then the user’s guess', () => {
    expect(estimateDuration(person(), [], 10).basis).toBe('typical');
    const e = estimateDuration(person({ typicalMinutes: 45 }), [], 10);
    expect(e).toMatchObject({ minutes: 45, basis: 'set' });
  });
  it('moves toward confirmed call lengths as they accumulate', () => {
    const p = person({ typicalMinutes: 15 });
    const one = estimateDuration(p, [talk(p, 5, { durationMin: 60 })], 5);
    const five = estimateDuration(p, [1, 2, 3, 4, 5].map((d) => talk(p, d, { durationMin: 60 })), 1);
    expect(one.basis).toBe('learned');
    expect(one.minutes).toBe(30);
    expect(five.minutes).toBeGreaterThanOrEqual(45);
  });
  it('ignores unconfirmed and unanswered interactions', () => {
    const p = person();
    expect(estimateDuration(p, [talk(p, 2), talk(p, 3, { outcome: 'no_answer', durationMin: 50 })], 2).samples).toBe(0);
  });
});

describe('recommendations for a window', () => {
  it('a long talker becomes a text suggestion when you only have 5 minutes', () => {
    const p = person({ typicalMinutes: 45 });
    const [r] = recommendForTime(ctx([p]), 5);
    expect(r.via).toBe('text');
  });
  it('prefers a call that fits over one that does not', () => {
    const short = person({ typicalMinutes: 10, daysAgo: 60 }), long = person({ typicalMinutes: 60, daysAgo: 60 });
    expect(recommendForTime(ctx([long, short]), 15)[0].person.id).toBe(short.id);
  });
  it('respects the other person’s time zone', () => {
    // 6pm local in the test zone; pick a zone ~12h away so it is the middle of their night.
    const here = new Date(NOW).getTimezoneOffset();
    const far = here > 0 ? 'Asia/Kolkata' : 'America/Los_Angeles';
    const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: far, hour: 'numeric', hourCycle: 'h23' }).format(NOW));
    const p = person({ timeZone: far });
    const [r] = recommendForTime(ctx([p]), 30);
    if (hour < 8 || hour >= 22) expect(r.via).toBe('text');
    else expect(r.via).toBe('call');
  });
  it('boosts a recent missed attempt but not one from an hour ago', () => {
    const a = person(), b = person(), c = person();
    const recs = recommendForTime(ctx([a, b, c], [
      talk(b, 3, { outcome: 'no_answer' }),
      { ...talk(c, 0, { outcome: 'voicemail' }), at: new Date(NOW.getTime() - 3_600_000).toISOString() },
    ]), 30);
    expect(recs.map((r) => r.person.id)).toEqual([b.id, a.id, c.id]);
  });
  it('boosts upcoming life events and relationship priority', () => {
    const a = person(), b = person(), c = person({ priority: 'high' });
    const ev = { id: 'e', personId: b.id, title: 'Surgery', date: addDays(NOW, 2).toISOString() };
    const recs = recommendForTime(ctx([a, b, c], [], [ev]), 30);
    expect(recs[0].person.id).toBe(b.id);
    expect(recs[1].person.id).toBe(c.id);
  });
  it('excludes snoozed, paused and just-contacted people', () => {
    const a = person({ status: 'paused' }), b = person({ snoozedUntil: addDays(NOW, 1).toISOString() }), c = person();
    expect(recommendForTime(ctx([a, b, c], [talk(c, 0)]), 30)).toHaveLength(0);
  });
});

describe('queue', () => {
  const people = () => [20, 25, 30, 30, 45, 15].map((m, i) => person({ typicalMinutes: m, daysAgo: 60 + i * 20 }));
  it('fits a two-hour drive without overbooking', () => {
    const q = buildQueue(ctx(people()), 120);
    expect(q.items.length).toBeGreaterThanOrEqual(3);
    expect(q.plannedMin).toBeLessThanOrEqual(120);
    expect(q.items.length + q.bench.length).toBe(6);
  });
  it('empty when there is no one, or no time', () => {
    expect(buildQueue(ctx([]), 60).items).toHaveLength(0);
    expect(buildQueue(ctx(people()), 0).items).toHaveLength(0);
  });
  it('keeps the user’s order across a recalculation and drops what no longer fits', () => {
    const ps = people();
    const first = buildQueue(ctx(ps), 120);
    const order = first.items.map((i) => i.person.id).reverse();
    const again = buildQueue(ctx(ps), 120, { keepIds: order });
    expect(again.items.map((i) => i.person.id).slice(0, order.length)).toEqual(order);
    const less = buildQueue(ctx(ps), 40, { keepIds: order });
    expect(less.plannedMin).toBeLessThanOrEqual(50);
    expect(less.items.length).toBeLessThan(first.items.length);
  });
  it('skip/replace: excluded people never come back', () => {
    const ps = people();
    const q = buildQueue(ctx(ps), 120, { excludeIds: [ps[0].id, ps[5].id] });
    expect(q.items.concat(q.bench).some((r) => r.person.id === ps[0].id)).toBe(false);
  });
  it('remaining time follows the clock and never goes negative', () => {
    expect(remainingMinutes(120, NOW, new Date(NOW.getTime() + 35 * 60_000))).toBe(85);
    expect(remainingMinutes(20, NOW, new Date(NOW.getTime() + 90 * 60_000))).toBe(0);
  });
});
