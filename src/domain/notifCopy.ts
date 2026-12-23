/** Notification wording. Personal statements appear only when the stored data supports them. */
import { PersonState } from './recommend';
import { shortReminder } from './starters';
import { Tone } from './types';
import { BRAND } from '../config/brand';

export interface Copy { title: string; body: string }

export function notificationCopy(s: PersonState, tone: Tone, hideDetails: boolean, now: Date): Copy {
  const n = s.person.firstName;
  if (hideDetails) return { title: BRAND.name, body: 'Have a few minutes? Someone might love hearing from you.' };
  const d = s.daysSince;
  const reminder = shortReminder(s, now);
  let title: string;
  if (d === null) {
    title = { warm: `Thinking of ${n}?`, casual: `${n} came up`, minimal: n, direct: `Call ${n}`, playful: `Guess who: ${n}` }[tone];
  } else {
    const since = s.approx ? 'a while' : `${d} days`;
    title = {
      warm: `It's been ${since} since you caught up with ${n}.`,
      casual: `${n} — it's been ${since}.`,
      minimal: `${n} · ${s.approx ? 'a while' : `${d}d`}`,
      direct: `Call ${n}. It's been ${since}.`,
      playful: `Hey stranger — ${n}, ${since} ago.`,
    }[tone];
  }
  const body = tone === 'minimal' ? '' : reminder ?? { warm: 'A few minutes is plenty.', casual: 'Got a minute?', minimal: '', direct: 'Now is a good time.', playful: 'Go on, say hi.' }[tone];
  return { title, body };
}
