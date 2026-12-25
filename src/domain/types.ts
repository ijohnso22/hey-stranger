export type ID = string;
export type ISO = string; // ISO-8601 timestamp
export type Method = 'call' | 'text' | 'video' | 'in_person';
export type Priority = 'high' | 'normal' | 'low';
export type LastMethod = 'call' | 'text' | 'in_person';
export type DayPart = 'morning' | 'afternoon' | 'evening';

export interface Circle { id: ID; name: string }

export interface Person {
  id: ID;
  firstName: string;
  lastName?: string;
  photoUri?: string;
  phone?: string;
  birthday?: string; // "MM-DD" or "YYYY-MM-DD"
  location?: string;
  timeZone?: string; // IANA
  circleId?: ID;
  preferredMethod?: Method;
  cadenceDays: number;
  /** User-entered baseline. Logged interactions take precedence when newer. Never invented. */
  lastContactAt?: ISO;
  lastContactApprox?: boolean;
  /** How that baseline contact happened, if the user said. */
  lastContactMethod?: LastMethod;
  priority: Priority;
  /** User's own guess at how long calls usually run, until we have logged data. */
  typicalMinutes?: number;
  /** When they're usually reachable, in THEIR local time. Empty = unknown. */
  availability?: DayPart[];
  notes?: string;
  partnerName?: string;
  children?: string;
  interests?: string;
  career?: string;
  goals?: string;
  /** Confirmed details worth remembering. */
  facts: string[];
  /** Confirmed things to ask about next time. */
  topics: string[];
  status: 'active' | 'paused' | 'archived';
  snoozedUntil?: ISO;
  createdAt: ISO;
  isSample?: boolean;
}

export type Outcome = 'talked' | 'in_person' | 'message' | 'voicemail' | 'no_answer' | 'didnt';
export const MEANINGFUL: Outcome[] = ['talked', 'in_person', 'message'];
export const ATTEMPTS: Outcome[] = ['voicemail', 'no_answer'];

export interface Interaction {
  id: ID;
  personId: ID;
  at: ISO;
  outcome: Outcome;
  /** User-confirmed length of the conversation, minutes. */
  durationMin?: number;
  note?: string;
  isSample?: boolean;
}

export interface LifeEvent {
  id: ID;
  personId: ID;
  title: string;
  date: ISO;
  approx?: boolean;
  done?: boolean;
  isSample?: boolean;
}

export type SelectionMode = 'random' | 'smart' | 'longest' | 'circle' | 'followup';
export type Tone = 'warm' | 'casual' | 'minimal' | 'direct' | 'playful';

export interface ReminderSchedule {
  kind: 'off' | 'daily' | 'days' | 'everyX' | 'weekly' | 'monthly';
  /** "HH:MM" 24h, local wall-clock. Several entries = several reminders per day. */
  times: string[];
  /** 0=Sun..6=Sat. Used by 'days' (many) and 'weekly' (first entry). */
  days: number[];
  everyX: number;
  dayOfMonth: number;
  quietStart: string;
  quietEnd: string;
}

export interface Settings {
  schedule: ReminderSchedule;
  mode: SelectionMode;
  modeCircleId?: ID;
  tone: Tone;
  hideDetailsOnLockScreen: boolean;
  appLock: boolean;
  direction: 'A' | 'B' | 'C';
  appearance: 'system' | 'light' | 'dark';
  cloudAiConsent: boolean;
}

export interface TimeSession {
  id: ID;
  totalMin: number;
  startedAt: ISO;
  roadTrip: boolean;
  queueIds: ID[];
  skippedIds: ID[];
  doneIds: ID[];
}
