# Project status — checkpoint 1 (2026-12-23)

**State:** functional MVP (Phase 2) plus a working first version of I've Got Time. Runs in the browser preview; builds for iOS. **Not yet run on a physical phone.**

## Completed
- Research (RESEARCH.md), architecture, three visual directions (live-switchable), icon applied.
- Onboarding (name → add people → reminder rhythm → I've Got Time intro), skippable.
- Home: featured person, days since, last conversation, something to ask, upcoming events; Call / Text / Someone else / Remind me later / We already spoke / Surprise me; calm reveal animation (off with Reduce Motion).
- Recommendation engine: true random, smart random, longest since, circle, life-events-first; snooze/pause/archive/recent-contact rules; repeat prevention; graceful "all caught up → pick early".
- **I've Got Time:** 5/10/15/20/30 min, 1 hour, road trip, custom. Ranked picks or a multi-person queue that fits the window; skip, replace, reorder, shuffle; recalculates remaining time after each call; learns call length from confirmed durations; time-zone and availability aware; boosts life events and missed attempts; never shows a countdown.
- People: circles, search, profile with timeline, facts, topics, life events, pause/archive/delete; add/edit with all optional fields; one-at-a-time contact picker import with duplicate check.
- Logging: six outcomes, duration, notes (keyboard dictation), on-device "pull out things to remember" with review, follow-up date; edit/delete any entry; log conversations that happened elsewhere.
- Notifications: local, rolling 20-reminder window, schedule kinds (daily / chosen days / every X days / weekly / monthly / several per day), quiet hours, five tones, lock-screen privacy, action buttons.
- Insights ("Lately"): this week/month, orbit view with list alternative, gone quiet, coming up, 12-week grid. No scores or streaks.
- Settings: schedule, mode, tone, privacy, app lock, look, circles, export, remove sample data, delete everything.

## Added 2026-12-24
- Installable web app (manifest, icons, offline service worker, tel:/sms: hand-off), auto-deployed to GitHub Pages from `main`. Offline launch verified in a browser; **not yet verified on the founder's iPhone**.

## Tested
- 42 unit tests (vitest) on the engine: eligibility edge cases, all modes, 600 contacts, time-fit, queue, learned durations, schedule incl. DST + quiet hours, note extraction, notification copy, birthdays.
- Automated browser walkthrough (Playwright, 390×844) of every screen and main flow incl. reload persistence, theme switch, sample-data removal. No console errors.
- `expo export -p ios` bundles successfully; `tsc --noEmit` clean.

## NOT tested (needs a real iPhone/Android)
Placing calls/texts, notification delivery and action buttons, contact picker, Face ID lock, haptics, share-sheet export, Dynamic Type at the largest sizes, VoiceOver.

## Simulated / not real yet
- Browser preview: calls/texts are not placed; no notifications; export is copy-to-clipboard.
- "AI" note helper is rule-based and on-device. No cloud AI, no voice recording/transcription (keyboard dictation only).
- Drive mode is guidance text only. No Siri/CarPlay/widgets, accounts, sync or subscriptions.

## Known issues
- Date entry is typed (MM/DD) or quick chips — no native date picker yet.
- No photo picker; photos only arrive via contact import.
- Data is stored as one JSON document in AsyncStorage (fine to a few hundred people; see D3).
- Scheduled notifications name a person chosen at scheduling time; if you call them first, the next app open re-plans.
- Could not run `expo-doctor` (api.expo.dev blocked in the build sandbox); versions were pinned from the SDK's bundled list.

## Decisions needed from the founder
See NEXT_STEPS.md § Decisions.
