/** When reminders fire. Works in local wall-clock time, so DST shifts and travel keep "9:30am" at 9:30am. */
import { ReminderSchedule } from './types';
import { addDays, parseHHMM, startOfDay } from './time';

export function inQuietHours(minuteOfDay: number, s: Pick<ReminderSchedule, 'quietStart' | 'quietEnd'>): boolean {
  const a = parseHHMM(s.quietStart);
  const b = parseHHMM(s.quietEnd);
  if (a === b) return false;
  return a < b ? minuteOfDay >= a && minuteOfDay < b : minuteOfDay >= a || minuteOfDay < b;
}

function dayMatches(s: ReminderSchedule, day: Date, anchor: Date): boolean {
  switch (s.kind) {
    case 'off':
      return false;
    case 'daily':
      return true;
    case 'days':
      return s.days.includes(day.getDay());
    case 'weekly':
      return day.getDay() === (s.days[0] ?? 0);
    case 'everyX': {
      const n = Math.round((startOfDay(day).getTime() - startOfDay(anchor).getTime()) / 86_400_000);
      return n % Math.max(1, s.everyX) === 0;
    }
    case 'monthly': {
      const last = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
      return day.getDate() === Math.min(s.dayOfMonth, last);
    }
  }
}

/** Upcoming fire times after `from`. Capped well under iOS's 64 pending-notification limit. */
export function nextFireDates(s: ReminderSchedule, from: Date, count = 24, horizonDays = 120): Date[] {
  const out: Date[] = [];
  const times = [...new Set(s.times)].sort();
  for (let i = 0; i <= horizonDays && out.length < count; i++) {
    const day = addDays(startOfDay(from), i);
    if (!dayMatches(s, day, from)) continue;
    for (const t of times) {
      const mins = parseHHMM(t);
      if (inQuietHours(mins, s)) continue;
      const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(mins / 60), mins % 60);
      if (d > from && out.length < count) out.push(d);
    }
  }
  return out;
}
