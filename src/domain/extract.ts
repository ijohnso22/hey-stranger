/**
 * On-device note organiser. Rule-based, no network, no model. It only ever re-uses the user's own sentences —
 * it classifies them and resolves obvious date phrases. Every suggestion is reviewed before it is saved.
 */
import { addDays } from './time';

export interface Suggestion {
  kind: 'event' | 'topic' | 'fact';
  text: string;
  date?: Date;
  approx?: boolean;
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function resolveDate(text: string, now: Date): { date: Date; approx: boolean } | null {
  const t = text.toLowerCase();
  if (/\btomorrow\b/.test(t)) return { date: addDays(now, 1), approx: false };
  let m = t.match(/\bin (\d+|a|two|three|four) (day|week|month)s?\b/);
  if (m) {
    const n = ({ a: 1, two: 2, three: 3, four: 4 } as Record<string, number>)[m[1]] ?? Number(m[1]);
    const mult = m[2] === 'day' ? 1 : m[2] === 'week' ? 7 : 30;
    return { date: addDays(now, n * mult), approx: m[2] !== 'day' };
  }
  if (/\bnext week\b/.test(t)) return { date: addDays(now, 7), approx: true };
  if (/\bnext month\b/.test(t)) return { date: addDays(now, 30), approx: true };
  m = t.match(new RegExp(`\\b(next |this |on )?(${DAYS.join('|')})\\b`));
  if (m) {
    const target = DAYS.indexOf(m[2]);
    let delta = (target - now.getDay() + 7) % 7;
    if (delta === 0) delta = 7;
    // "next Thursday" said early in the week usually means the following week's.
    if (m[1]?.trim() === 'next' && delta <= 2) delta += 7;
    return { date: addDays(now, delta), approx: false };
  }
  m = t.match(new RegExp(`\\b(${MONTHS.join('|')})(?: (\\d{1,2}))?\\b`));
  if (m && !(m[1] === 'may' && !m[2] && !/\bin may\b/.test(t))) {
    const month = MONTHS.indexOf(m[1]);
    const day = m[2] ? Number(m[2]) : 1;
    let d = new Date(now.getFullYear(), month, day);
    if (d.getTime() < now.getTime() - 86_400_000) d = new Date(now.getFullYear() + 1, month, day);
    return { date: d, approx: !m[2] };
  }
  return null;
}

const TOPIC = /\b(trying to|wants? to|hoping to|thinking (about|of)|planning|getting (back )?into|looking (for|into)|training for|working on|applying|interview)/i;
const FILLER = /^(talked|spoke|chatted|caught up|called|texted)\b[^,.]*$/i;

export function extractSuggestions(note: string, now: Date): Suggestion[] {
  const parts = note
    .split(/(?<=[.!?])\s+|\n+|;\s*|,\s+(?:and |but )(?=\w+ (?:is|are|has|have|was|'s)\b)|\s+and (?=(?:he|she|they|his|her|their)(?:'s|'re)? )/i)
    .map((s) => s.trim().replace(/[.,;]+$/, ''))
    .filter((s) => s.length > 8 && !FILLER.test(s));
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const raw of parts) {
    const text = raw.charAt(0).toUpperCase() + raw.slice(1);
    if (seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    const when = resolveDate(raw, now);
    if (when) out.push({ kind: 'event', text, date: when.date, approx: when.approx });
    else if (TOPIC.test(raw)) out.push({ kind: 'topic', text });
    else out.push({ kind: 'fact', text });
  }
  return out.slice(0, 8);
}
