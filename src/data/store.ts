import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Circle, Interaction, LifeEvent, Person, Settings, TimeSession } from '../domain/types';
import { addDays, uid } from '../domain/time';
import { DEFAULT_CIRCLES, sampleData } from './seed';

/** Storage that never throws: if the device store is unavailable (private mode, sandboxed preview) we run in memory. */
const memory = new Map<string, string>();
const safeStorage = {
  getItem: async (k: string) => { try { return await AsyncStorage.getItem(k); } catch { return memory.get(k) ?? null; } },
  setItem: async (k: string, v: string) => { try { await AsyncStorage.setItem(k, v); } catch { memory.set(k, v); } },
  removeItem: async (k: string) => { try { await AsyncStorage.removeItem(k); } catch { memory.delete(k); } },
};

export const DEFAULT_SETTINGS: Settings = {
  schedule: { kind: 'daily', times: ['18:30'], days: [1, 2, 3, 4, 5], everyX: 3, dayOfMonth: 1, quietStart: '21:00', quietEnd: '08:00' },
  mode: 'smart',
  tone: 'warm',
  hideDetailsOnLockScreen: false,
  appLock: false,
  direction: 'B',
  appearance: 'system',
  cloudAiConsent: false,
};

interface Data {
  name: string;
  onboarded: boolean;
  settings: Settings;
  circles: Circle[];
  people: Person[];
  interactions: Interaction[];
  events: LifeEvent[];
  recentPickIds: string[];
  featuredId: string | null;
  session: TimeSession | null;
}
interface Actions {
  hydrated: boolean;
  set: (patch: Partial<Data>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addPerson: (p: Partial<Person> & { firstName: string }) => string;
  updatePerson: (id: string, patch: Partial<Person>) => void;
  deletePerson: (id: string) => void;
  snooze: (id: string, days: number) => void;
  log: (i: Omit<Interaction, 'id' | 'at'> & { at?: string }) => string;
  updateInteraction: (id: string, patch: Partial<Interaction>) => void;
  deleteInteraction: (id: string) => void;
  addEvent: (e: Omit<LifeEvent, 'id'>) => void;
  updateEvent: (id: string, patch: Partial<LifeEvent>) => void;
  deleteEvent: (id: string) => void;
  feature: (id: string | null) => void;
  loadSample: () => void;
  removeSample: () => void;
  deleteEverything: () => void;
}
export type State = Data & Actions;

const initial: Data = {
  name: '', onboarded: false, settings: DEFAULT_SETTINGS, circles: DEFAULT_CIRCLES,
  people: [], interactions: [], events: [], recentPickIds: [], featuredId: null, session: null,
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      hydrated: false,
      set: (patch) => set(patch),
      updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
      addPerson: (p) => {
        const id = uid();
        const person: Person = { cadenceDays: 30, priority: 'normal', facts: [], topics: [], status: 'active', createdAt: new Date().toISOString(), ...p, id };
        set({ people: [...get().people, person] });
        return id;
      },
      updatePerson: (id, patch) => set({ people: get().people.map((p) => (p.id === id ? { ...p, ...patch } : p)) }),
      deletePerson: (id) => {
        const s = get();
        set({
          people: s.people.filter((p) => p.id !== id),
          interactions: s.interactions.filter((i) => i.personId !== id),
          events: s.events.filter((e) => e.personId !== id),
          featuredId: s.featuredId === id ? null : s.featuredId,
        });
      },
      snooze: (id, days) => get().updatePerson(id, { snoozedUntil: addDays(new Date(), days).toISOString() }),
      log: (i) => {
        const id = uid();
        set({ interactions: [...get().interactions, { ...i, id, at: i.at ?? new Date().toISOString() }] });
        return id;
      },
      updateInteraction: (id, patch) => set({ interactions: get().interactions.map((i) => (i.id === id ? { ...i, ...patch } : i)) }),
      deleteInteraction: (id) => set({ interactions: get().interactions.filter((i) => i.id !== id) }),
      addEvent: (e) => set({ events: [...get().events, { ...e, id: uid() }] }),
      updateEvent: (id, patch) => set({ events: get().events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }),
      deleteEvent: (id) => set({ events: get().events.filter((e) => e.id !== id) }),
      feature: (id) => set({ featuredId: id, recentPickIds: id ? [id, ...get().recentPickIds.filter((x) => x !== id)].slice(0, 8) : get().recentPickIds }),
      loadSample: () => {
        const s = get();
        if (s.people.some((p) => p.isSample)) return;
        const d = sampleData();
        set({ people: [...s.people, ...d.people], interactions: [...s.interactions, ...d.interactions], events: [...s.events, ...d.events] });
      },
      removeSample: () => {
        const s = get();
        const gone = new Set(s.people.filter((p) => p.isSample).map((p) => p.id));
        set({
          people: s.people.filter((p) => !p.isSample),
          interactions: s.interactions.filter((i) => !gone.has(i.personId)),
          events: s.events.filter((e) => !gone.has(e.personId)),
          featuredId: s.featuredId && gone.has(s.featuredId) ? null : s.featuredId,
          recentPickIds: s.recentPickIds.filter((id) => !gone.has(id)),
          session: null,
        });
      },
      deleteEverything: () => set({ ...initial }),
    }),
    {
      name: 'hey-stranger/v1',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ hydrated, ...rest }) => Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as State,
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);

/** Snapshot of everything the engines need. */
export function ctxFrom(s: Pick<State, 'people' | 'interactions' | 'events' | 'recentPickIds'>, now = new Date()) {
  return { people: s.people, interactions: s.interactions, events: s.events, recentPickIds: s.recentPickIds, now };
}
export function exportJSON(): string {
  const { name, settings, circles, people, interactions, events } = useStore.getState();
  return JSON.stringify({ app: 'Hey Stranger', exportedAt: new Date().toISOString(), version: 1, name, settings, circles, people, interactions, events }, null, 2);
}

// Belt and braces: never leave the app on a blank screen if rehydration stalls.
setTimeout(() => { if (!useStore.getState().hydrated) useStore.setState({ hydrated: true }); }, 2500);
