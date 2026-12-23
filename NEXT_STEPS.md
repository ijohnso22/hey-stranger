# Next steps

## Recommended next task
**Run it on your iPhone with Expo Go and fix what real hardware reveals** (notifications, call hand-off, contact picker, type sizes). Everything below depends on that.

1. On a Mac or PC with Node 20+: unzip the project, `npm install`, `npx expo start`.
2. Install **Expo Go** from the App Store, scan the QR code with the Camera app (same Wi-Fi; add `--tunnel` if it can't connect).
3. Cost: free. Note Expo Go only runs the newest SDK: this project is on SDK 58; when SDK 59 ships (expected January) run `npx expo install expo@latest --fix`.

## Then
- Native date/time pickers; photo picker.
- Move storage to SQLite (expo-sqlite) with a migration from the JSON document.
- Notification deep-links: verify action buttons on device; add "tomorrow"/"next week" snooze choices.
- I've Got Time v2: weekday/time-of-day patterns per person, travel-time presets, calendar-aware suggestions.
- Voice notes with on-device transcription (needs a development build).
- Home-screen widget and Siri/App Intents ("I've got 20 minutes") — development build required.
- Accessibility pass with VoiceOver and largest Dynamic Type.
- TestFlight build via EAS (needs Apple Developer Program).

## Decisions for the founder
1. **Name.** "Hey Stranger" is workable but not clear: heystranger.com is taken (parked), store search for it is crowded with random-chat apps, and no formal USPTO search has been done. Keep it and buy a variant domain, or shortlist alternatives? (`getheystranger.com` was registered 2024-12-26 — is that yours?)
2. **Visual direction.** I made the icon's red-and-cream the default theme (direction B). Your earlier lean was forest green (A). Both are in Settings → Look. Pick one to commit to.
3. **Apple Developer Program** ($99/year) is required for TestFlight and the App Store. Not needed for Expo Go testing. Approve when ready.
4. **Pricing** (later): research suggests free up to ~10 people, premium around $3.99/mo · $24.99/yr · $59.99 lifetime. No paywall is built.
5. **Cloud AI:** stay on-device only, or allow an opt-in cloud summary later (needs a small backend and has per-use cost)?
