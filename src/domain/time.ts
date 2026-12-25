export const DAY = 86_400_000;
export const MIN = 60_000;

export function daysBetween(a: Date, b: Date): number {
  return Math.floor((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY + 0.5);
}
export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Hour (0-23.99) right now in an IANA zone; falls back to device time when unknown/unsupported. */
export function localHourIn(now: Date, timeZone?: string): number {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now);
      const h = Number(parts.find((p) => p.type === 'hour')?.value);
      const m = Number(parts.find((p) => p.type === 'minute')?.value);
      if (!Number.isNaN(h)) return h + (Number.isNaN(m) ? 0 : m / 60);
    } catch {
      /* fall through */
    }
  }
  return now.getHours() + now.getMinutes() / 60;
}
export function localTimeLabel(now: Date, timeZone?: string): string | null {
  if (!timeZone) return null;
  try {
    return new Intl.DateTimeFormat(undefined, { timeZone, hour: 'numeric', minute: '2-digit' }).format(now);
  } catch {
    return null;
  }
}

export function sinceLabel(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return '1 day';
  return `${days} days`;
}
/** Softer wording for approximate dates. */
export function approxSince(days: number): string {
  if (days < 14) return 'about a week';
  if (days < 45) return 'about a month';
  if (days < 335) return `about ${Math.round(days / 30)} months`;
  if (days < 548) return 'about a year';
  return `about ${Math.round(days / 365)} years`;
}
export function cadenceLabel(days: number): string {
  if (days === 1) return 'every day';
  if (days === 7) return 'every week';
  if (days === 14) return 'every 2 weeks';
  if (days === 30) return 'every month';
  if (days === 90) return 'every 3 months';
  if (days === 180) return 'every 6 months';
  if (days === 365) return 'every year';
  return `every ${days} days`;
}
export function minutesLabel(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m}` : h === 1 ? '1 hour' : `${h} hours`;
}
export function dateLabel(d: Date, now = new Date()): string {
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}
export function relativeDay(d: Date, now: Date): string {
  const n = daysBetween(now, d);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  if (n > 1 && n < 7) return `on ${d.toLocaleDateString(undefined, { weekday: 'long' })}`;
  if (n < -1 && n > -7) return `last ${d.toLocaleDateString(undefined, { weekday: 'long' })}`;
  if (n >= 7) return `in ${n} days`;
  return `${-n} days ago`;
}

/** Next occurrence (today counts) of a "MM-DD" / "YYYY-MM-DD" birthday. */
export function nextBirthday(birthday: string | undefined, now: Date): Date | null {
  if (!birthday) return null;
  const m = birthday.match(/(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  let d = new Date(now.getFullYear(), month, day);
  if (d.getMonth() !== month) d = new Date(now.getFullYear(), month, 28); // Feb 29 in a non-leap year
  if (startOfDay(d) < startOfDay(now)) d = new Date(now.getFullYear() + 1, month, day);
  return d;
}

export function parseHHMM(s: string): number {
  const [h, m] = s.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
export function fmtHHMM(s: string): string {
  const d = new Date(2000, 0, 1, 0, parseHHMM(s));
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** "Last spoke" / "Last texted" / "Last saw each other" — falls back to the neutral "Last in touch" when unknown. */
export function lastVerb(method: 'call' | 'text' | 'in_person' | null | undefined): string {
  return method === 'call' ? 'Last spoke' : method === 'text' ? 'Last texted' : method === 'in_person' ? 'Last saw each other' : 'Last in touch';
}
