# Architecture

```
App.tsx                 fonts, theme, navigation, notification wiring, app lock
src/config/brand.ts     product name, slogan, brand colours
src/domain/             pure TypeScript — no React, no Expo (unit-tested)
  types.ts              Person, Interaction, LifeEvent, Circle, Settings, TimeSession
  recommend.ts          who to suggest (5 modes)
  timeFit.ts            I've Got Time: duration estimates, ranking, queue
  starters.ts           conversation reminders from confirmed data only
  extract.ts            on-device note organiser
  schedule.ts           reminder fire times, quiet hours
  notifCopy.ts          notification wording per tone
src/data/store.ts       zustand store, persisted to AsyncStorage (key hey-stranger/v1)
src/data/seed.ts        default circles + fictional sample people (isSample)
src/services/           notifications, contacts picker, call/text, haptics
src/theme, src/ui       palettes (A/B/C × light/dark), typography, components
src/screens/            Onboarding, Home, GotTime, People, PersonDetail, EditPerson, Log, Insights, Settings
tests/                  vitest
```

## Data model
`Person` (cadenceDays, optional baseline lastContactAt + approx flag, priority, typicalMinutes, availability, timeZone, facts[], topics[], status, snoozedUntil) · `Interaction` (outcome, at, durationMin?, note?) · `LifeEvent` (title, date, approx?, done?) · `Circle` · `Settings` · `TimeSession`. Everything is local; export is plain JSON.

**Meaningful contact** = talked, met in person, or sent a message. Voicemail / no answer are *attempts*: they never reset the clock. Last contact = the later of the user's baseline and the latest meaningful interaction.

## Selection algorithm (`recommend.ts`)
1. **Selectable** = active, not snoozed, and not contacted within `min(2 days, cadence/2)`.
2. **Due** = unknown history, or `daysSince ≥ cadenceDays`. Modes draw from due people; if none are due the caller may pass `allowEarly` (the "pick someone anyway" path and Surprise Me).
3. Modes
   - **random / circle:** uniform over due people (circle filters first).
   - **longest:** max daysSince; unknown history sorts first.
   - **followup:** nearest open life event within −7…+7 days; otherwise smart.
   - **smart:** weighted draw, `weight = clamp(ratio, 0.05, 5)^1.5 × priority × repeat × event`
     - `ratio = daysSince / cadenceDays` (unknown → 1.5), so a weekly mum 4 weeks late outranks a twice-a-year friend 20 days late
     - priority: high 1.6 · normal 1 · low 0.6
     - repeat: ×0.15 if among the last 3 suggestions, ×0.5 if among the last 8
     - event: ×1.5 with a life event this week
4. "Someone else" passes the ids already seen; when everyone has been seen it wraps around rather than dead-ending.

## I've Got Time (`timeFit.ts`)
**Duration estimate.** Prior = the user's own guess, else a default that grows with the gap (15 → 30 min). With n confirmed call lengths (latest 8): `estimate = (n·median + 2·prior)/(n+2)`, rounded to 5. Labelled in the UI as "based on your past calls" / "your estimate" / "a typical catch-up".

**Score per person for a window of M minutes** (multiplicative):
| Signal | Effect |
|---|---|
| Their local hour outside 8:00–21:30 | becomes a text suggestion, ×0.45 |
| Inside / outside their known free times | ×1.25 / ×0.6 |
| Call fits and fills ≥ half of a ≤60-min window | ×1.2 |
| Slightly long (≤ 1.25 × M) | ×0.7, "might run a little over" |
| Far too long | becomes a text suggestion, ×0.6 |
| Overdue ratio, relationship priority | `clamp(ratio, .15, 4)^1.2` × 1.5 / 1 / 0.7 |
| Life event this week · birthday within 3 days | ×1.7 · ×1.5 |
| Unanswered attempt in the last 14 days | ×1.4 ("you tried Tuesday") |
| Attempt in the last 6 hours | ×0.25 |

**Queue.** Greedy by score until the window is full (max 6). The user's current order (`keepIds`) is honoured first, so skip / replace / reorder survive recalculation; skipped and already-contacted people are excluded. Calls come before texts; texts only fill a queue with no callable people left. Remaining time = total − wall-clock elapsed, recomputed whenever the screen regains focus (i.e. after each call + log). At zero the queue empties with a no-pressure message.

**Learning loop.** Log sheet → "About how long?" (pre-selected from elapsed time when the call was started in-app, always user-confirmed) → feeds the estimate.

## Notifications
`nextFireDates(schedule)` → for each date run `pick()` **as of that date** → schedule a local notification with copy from `notifCopy`. Re-planned (debounced) on app open and whenever people/interactions/events/settings change. Actions: Call now, Text, Snooze, Someone else, Mark as contacted.

## Privacy
No network calls in the app. No analytics SDKs. Contacts arrive one at a time through the system picker. Optional biometric lock. Export and full delete in Settings.
