import { Interaction, Person } from '../src/domain/types';
import { addDays } from '../src/domain/time';

export const NOW = new Date(2026, 5, 15, 18, 0); // Mon 15 Jun 2026, 6pm local
let n = 0;
export function person(over: Partial<Person> & { daysAgo?: number | null } = {}): Person {
  const { daysAgo = 100, ...rest } = over;
  n++;
  return {
    id: `p${n}`, firstName: `P${n}`, cadenceDays: 30, priority: 'normal', facts: [], topics: [], status: 'active',
    createdAt: NOW.toISOString(), lastContactAt: daysAgo === null ? undefined : addDays(NOW, -daysAgo).toISOString(), ...rest,
  };
}
export function talk(p: Person, daysAgo: number, over: Partial<Interaction> = {}): Interaction {
  return { id: `i${++n}`, personId: p.id, at: addDays(NOW, -daysAgo).toISOString(), outcome: 'talked', ...over };
}
/** Deterministic RNG. */
export function seeded(seed = 1) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
