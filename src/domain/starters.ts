/** Conversation reminders. Everything here is assembled from text the user confirmed — nothing is generated or guessed. */
import { PersonState } from './recommend';
import { relativeDay } from './time';

export interface Reminder { label: string; text: string; quote?: boolean }

export function remindersFor(s: PersonState, now: Date): Reminder[] {
  const out: Reminder[] = [];
  if (s.event) {
    const d = new Date(s.event.date);
    const past = d.getTime() < now.getTime() && relativeDay(d, now) !== 'today';
    out.push({
      label: past ? 'Worth asking about' : 'Coming up',
      text: `${s.event.title} ${past ? 'was' : 'is'} ${s.event.approx ? 'around ' : ''}${relativeDay(d, now).replace(/^on /, '')}.`,
    });
  }
  if (s.birthdayInDays !== null && s.birthdayInDays <= 14) {
    out.push({
      label: 'Coming up',
      text: s.birthdayInDays === 0 ? `It's ${s.person.firstName}'s birthday today.` : `${s.person.firstName}'s birthday is in ${s.birthdayInDays} day${s.birthdayInDays === 1 ? '' : 's'}.`,
    });
  }
  if (s.person.topics[0]) out.push({ label: 'Something to ask', text: s.person.topics[0], quote: true });
  if (s.lastNote?.note) out.push({ label: 'Last time you spoke', text: s.lastNote.note });
  if (s.person.facts[0]) out.push({ label: 'Worth remembering', text: s.person.facts.slice(0, 2).join(' · ') });
  return out;
}

/** One-line version for queues and notifications. */
export function shortReminder(s: PersonState, now: Date): string | null {
  const r = remindersFor(s, now)[0];
  if (!r) return null;
  return r.quote ? `Ask: ${r.text}` : r.text;
}
