/** Fictional sample people so the app feels alive on first run. Everything is flagged isSample and removable in one tap. */
import { Circle, Interaction, LifeEvent, Person } from '../domain/types';
import { addDays } from '../domain/time';

export const DEFAULT_CIRCLES: Circle[] = [
  ['family', 'Immediate family'], ['extended', 'Extended family'], ['best', 'Best friends'], ['close', 'Close friends'],
  ['old', 'Old friends'], ['college', 'College friends'], ['mentors', 'Mentors'], ['work', 'Business relationships'], ['new', 'People I want to know better'],
].map(([id, name]) => ({ id, name }));

export function sampleData(now = new Date()): { people: Person[]; interactions: Interaction[]; events: LifeEvent[] } {
  const ago = (d: number, h = 18) => { const x = addDays(now, -d); x.setHours(h, 10, 0, 0); return x.toISOString(); };
  const md = (inDays: number) => { const x = addDays(now, inDays); return `${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const base = { priority: 'normal' as const, facts: [], topics: [], status: 'active' as const, createdAt: now.toISOString(), isSample: true };
  const people: Person[] = [
    { ...base, id: 's-jake', firstName: 'Jake', lastName: 'Miller', phone: '+1 555 010 0147', circleId: 'old', cadenceDays: 90, location: 'Denver, CO', timeZone: 'America/Denver', partnerName: 'Sarah', interests: 'Trail running, espresso', career: 'Product designer', facts: ['Partner is Sarah', 'Planning a trip to Italy'], topics: ['Did you end up taking that new job?'], availability: ['evening'] },
    { ...base, id: 's-mom', firstName: 'Linda', lastName: 'Okafor', phone: '+1 555 010 0102', circleId: 'family', cadenceDays: 7, priority: 'high', location: 'Raleigh, NC', timeZone: 'America/New_York', birthday: `1958-${md(12)}`, facts: ['Started a watercolor class on Tuesdays'], topics: ['How is the garden coming along?'], availability: ['morning', 'evening'] },
    { ...base, id: 's-david', firstName: 'David', lastName: 'Chen', phone: '+1 555 010 0188', circleId: 'close', cadenceDays: 30, location: 'Seattle, WA', timeZone: 'America/Los_Angeles', career: 'Software engineer', interests: 'Climbing', facts: ['Has been interviewing since spring'] },
    { ...base, id: 's-priya', firstName: 'Priya', lastName: 'Raman', phone: '+44 20 7946 0123', circleId: 'college', cadenceDays: 60, location: 'London, UK', timeZone: 'Europe/London', children: 'Anika (2)', facts: ['Moved to London last year'], topics: ['How is Anika settling into nursery?'], preferredMethod: 'call' },
    { ...base, id: 's-marcus', firstName: 'Marcus', lastName: 'Bell', phone: '+1 555 010 0156', circleId: 'best', cadenceDays: 14, priority: 'high', location: 'Chicago, IL', timeZone: 'America/Chicago', interests: 'Bulls, smoking brisket', topics: ['How did the half marathon go?'], availability: ['afternoon', 'evening'] },
    { ...base, id: 's-elena', firstName: 'Elena', lastName: 'Vasquez', phone: '+1 555 010 0119', circleId: 'mentors', cadenceDays: 90, location: 'Austin, TX', timeZone: 'America/Chicago', career: 'VP of Operations, retired in May', goals: 'Writing a book on leadership', facts: ['Retired in May', 'Writing a book'] },
    { ...base, id: 's-tom', firstName: 'Tom', lastName: 'Nguyen', phone: '+1 555 010 0171', circleId: 'extended', cadenceDays: 180, location: 'San Diego, CA', timeZone: 'America/Los_Angeles', partnerName: 'Kim', children: 'Leo and Mai' },
    { ...base, id: 's-aisha', firstName: 'Aisha', lastName: 'Karim', phone: '+1 555 010 0133', circleId: 'new', cadenceDays: 45, location: 'Brooklyn, NY', timeZone: 'America/New_York', interests: 'Ceramics, jazz', preferredMethod: 'text', facts: ['Met at Dana’s wedding'] },
    { ...base, id: 's-sam', firstName: 'Sam', lastName: 'Whitfield', phone: '+1 555 010 0164', circleId: 'work', cadenceDays: 120, priority: 'low', location: 'Boston, MA', timeZone: 'America/New_York', career: 'Runs a small design studio' },
  ];
  let n = 0;
  const i = (personId: string, d: number, over: Partial<Interaction> = {}): Interaction => ({ id: `s-i${++n}`, personId, at: ago(d), outcome: 'talked', isSample: true, ...over });
  const interactions: Interaction[] = [
    i('s-jake', 147, { durationMin: 35, note: 'Jake was interviewing for a new position and planning a trip to Italy with Sarah.' }),
    i('s-jake', 260, { durationMin: 40, note: 'Long catch-up after his move to Denver. He loves the trails.' }),
    i('s-jake', 371, { durationMin: 30 }),
    i('s-mom', 9, { durationMin: 25, note: 'She started a watercolor class and the tomatoes are finally coming in.' }),
    i('s-mom', 17, { durationMin: 20 }), i('s-mom', 24, { durationMin: 30 }), i('s-mom', 30, { durationMin: 20 }),
    i('s-david', 38, { durationMin: 15, note: 'Final-round interview coming up. He sounded nervous but ready.' }),
    i('s-david', 3, { outcome: 'no_answer' }),
    i('s-priya', 95, { durationMin: 50, note: 'Anika is starting nursery. Priya misses the college crew.' }),
    i('s-priya', 210, { durationMin: 45 }),
    i('s-marcus', 19, { durationMin: 10, note: 'Quick one. He is training for a half marathon.' }),
    i('s-marcus', 33, { durationMin: 15 }), i('s-marcus', 48, { durationMin: 10 }),
    i('s-elena', 120, { durationMin: 30, note: 'She retired in May and is outlining a book on leadership.' }),
    i('s-aisha', 52, { outcome: 'message', note: 'Traded ceramics studio recommendations.' }),
    i('s-sam', 40, { durationMin: 20, note: 'His studio just signed a big client.' }),
  ];
  const events: LifeEvent[] = [
    { id: 's-e1', personId: 's-david', title: 'Final-round interview', date: ago(1, 10), isSample: true },
    { id: 's-e2', personId: 's-marcus', title: 'Half marathon', date: ago(4, 8), isSample: true },
  ];
  return { people, interactions, events };
}
