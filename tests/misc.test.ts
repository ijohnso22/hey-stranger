import { describe, expect, it } from 'vitest';
import { extractSuggestions } from '../src/domain/extract';
import { inQuietHours, nextFireDates } from '../src/domain/schedule';
import { notificationCopy } from '../src/domain/notifCopy';
import { buildStates } from '../src/domain/recommend';
import { nextBirthday } from '../src/domain/time';
import { ReminderSchedule } from '../src/domain/types';
import { NOW, person } from './helpers';

const base: ReminderSchedule = { kind: 'daily', times: ['09:30'], days: [1, 3, 5], everyX: 3, dayOfMonth: 31, quietStart: '21:00', quietEnd: '08:00' };

describe('schedule', () => {
  it('daily, multiple per day, sorted and in the future', () => {
    const d = nextFireDates({ ...base, times: ['18:30', '09:30'] }, NOW, 4);
    expect(d.map((x) => [x.getDate(), x.getHours()])).toEqual([[15, 18], [16, 9], [16, 18], [17, 9]]);
  });
  it('selected weekdays only', () => {
    expect(nextFireDates({ ...base, kind: 'days' }, NOW, 6).every((x) => [1, 3, 5].includes(x.getDay()))).toBe(true);
  });
  it('every X days', () => {
    const d = nextFireDates({ ...base, kind: 'everyX' }, NOW, 3);
    expect(d.map((x) => x.getDate())).toEqual([18, 21, 24]);
  });
  it('monthly clamps to the last day of short months', () => {
    const d = nextFireDates({ ...base, kind: 'monthly' }, NOW, 3);
    expect(d.map((x) => [x.getMonth(), x.getDate()])).toEqual([[5, 30], [6, 31], [7, 31]]);
  });
  it('quiet hours suppress reminders, including overnight ranges', () => {
    expect(inQuietHours(23 * 60, base)).toBe(true);
    expect(inQuietHours(7 * 60, base)).toBe(true);
    expect(inQuietHours(12 * 60, base)).toBe(false);
    expect(nextFireDates({ ...base, times: ['22:00'] }, NOW, 3)).toHaveLength(0);
  });
  it('off schedules nothing', () => expect(nextFireDates({ ...base, kind: 'off' }, NOW)).toHaveLength(0));
  it('keeps the wall-clock time across a daylight-saving change', () => {
    const d = nextFireDates(base, new Date(2026, 2, 6, 12), 5); // spans US spring-forward (8 Mar 2026)
    expect(d.every((x) => x.getHours() === 9 && x.getMinutes() === 30)).toBe(true);
  });
});

describe('note organiser', () => {
  it('pulls details out of the example voice note without inventing any', () => {
    const note = "Talked to Mike today. His wife Jessica is pregnant, they're expecting in August, and he has an interview with a new company next Thursday. He's also trying to get back into golf.";
    const s = extractSuggestions(note, NOW);
    expect(s.some((x) => x.kind === 'event' && /interview/i.test(x.text) && x.date!.getDay() === 4)).toBe(true);
    expect(s.some((x) => x.kind === 'event' && /August/.test(x.text) && x.approx)).toBe(true);
    expect(s.some((x) => x.kind === 'topic' && /golf/.test(x.text))).toBe(true);
    for (const x of s) expect(note.toLowerCase()).toContain(x.text.toLowerCase().replace(/\.$/, ''));
  });
  it('empty note gives nothing', () => expect(extractSuggestions('', NOW)).toEqual([]));
});

describe('notification copy', () => {
  it('uses real numbers only, and hides everything when asked', () => {
    const [known] = buildStates({ people: [person({ firstName: 'Chris', daysAgo: 83 })], interactions: [], events: [], now: NOW });
    const [unknown] = buildStates({ people: [person({ firstName: 'Ana', daysAgo: null })], interactions: [], events: [], now: NOW });
    expect(notificationCopy(known, 'warm', false, NOW).title).toBe("It's been 83 days since you caught up with Chris.");
    expect(notificationCopy(unknown, 'warm', false, NOW).title).not.toMatch(/\d/);
    expect(notificationCopy(known, 'warm', true, NOW).body).not.toContain('Chris');
  });
});

describe('birthdays', () => {
  it('rolls to next year and survives Feb 29', () => {
    expect(nextBirthday('06-14', NOW)!.getFullYear()).toBe(2027);
    expect(nextBirthday('1990-06-15', NOW)!.getFullYear()).toBe(2026);
    expect(nextBirthday('02-29', NOW)).not.toBeNull();
  });
});
