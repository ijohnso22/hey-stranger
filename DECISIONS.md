# Decisions

- **D1 Expo SDK 58 + React Native + TypeScript.** One codebase for iOS/Android, free on-device testing through Expo Go, cloud builds later without a Mac. Everything used so far is in Expo Go.
- **D2 React Navigation directly, not Expo Router.** The app has five routes and no deep-link needs yet; avoiding URL-based routing lets the web preview run inside a sandboxed page. Revisit if we add universal links.
- **D3 Storage: one versioned JSON document in AsyncStorage (zustand persist).** Simplest thing that is offline, account-free and works identically in the preview. Trade-off: whole-document writes; plan a move to expo-sqlite before ~500 people or sync. Domain code doesn't know about storage, so the swap is contained.
- **D4 Selection and time-fit logic are pure functions with injected clock and RNG.** Makes "document the weighting algorithm and make it testable" true.
- **D5 Unknown last-contact stays unknown.** Stored as absent, shown as "No conversation logged yet", weighted as moderately due (1.5×). Approximate dates are flagged and worded "about 3 months".
- **D6 Contact import = system picker, one person at a time.** No address-book permission on iOS; matches "never require the whole address book".
- **D7 Notifications are local and pre-scheduled** in a rolling window (20, under iOS's 64 cap), re-planned on app open and data change. No server, no push token.
- **D8 "AI" v1 is on-device rules.** It only re-uses the user's own sentences and resolves obvious dates; the user approves each item. Cloud AI deferred until consent UI + backend exist.
- **D9 No call-log or message access.** Neither platform allows it; every interaction is user-confirmed. After Call/Text the log sheet is waiting.
- **D10 I've Got Time never shows a countdown** and, when time runs out, says so once and steps back. Estimates are "a guide, never a timer".
- **D11 Brand follows the founder's icon** (red #F93201, cream #FDF7E7). Default theme B "Hello"; A and C kept as options pending the founder's pick. Buttons use a deepened red (#D9330B) for legible text.
- **D12 No paywall, accounts, analytics or trackers in the MVP.**
- **D13 First phone distribution is a Home Screen web app on GitHub Pages** (public URL, founder approved). No cost, no Apple account, updates on push. Trade-off: no reminder notifications until a native build or a push server exists.
