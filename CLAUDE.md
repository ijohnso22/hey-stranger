# Hey Stranger — working notes for Claude

Read `PROJECT_STATUS.md` then `NEXT_STEPS.md` first. Don't re-research topics already in `RESEARCH.md`.

- **What it is:** local-first Expo (SDK 58) + TypeScript app that helps people keep in touch. Signature feature: **I've Got Time**.
- **Name is configurable:** `src/config/brand.ts` + `app.json`. Don't hardcode "Hey Stranger" in new screens (a few user-facing strings in Onboarding/Settings still do — tidy when touched).
- **Layers:** `src/domain` is pure TS (no React/Expo imports) and is the only place selection/time logic lives; it is unit-tested with vitest. `src/data` = zustand store persisted to AsyncStorage. `src/services` = native edges (notifications, contacts, call/text, haptics). `src/screens`, `src/ui`, `src/theme` = presentation.
- **Navigation:** React Navigation directly (native stack + bottom tabs), *not* Expo Router. The template `AGENTS.md` says to use Expo Router; that is overridden — see DECISIONS.md D2.
- **Expo APIs change every SDK.** Check `node_modules/<pkg>/build/*.d.ts` or docs.expo.dev before using one. e.g. `expo-contacts` picker lives in `expo-contacts/legacy` in SDK 58.
- **Rules that must hold:** never fabricate a last-contact date or personal detail; never assume a call happened; never time-pressure a conversation; no streaks/scores/guilt; nothing leaves the device without explicit consent; no secrets in client code; no paid services without founder approval.
- **Commands:** `npm test` (vitest) · `npm run typecheck` · `npx expo start` (phone via Expo Go) · `npm run build:web && node scripts/prepare-preview.mjs` (browser preview into `preview/`).
- **Approved design:** brand red `#F93201` + cream `#FDF7E7` from the founder's icon (`assets/icon.png`); default theme is direction B "Hello"; A "Forest" and C "Navy" stay selectable. Newsreader serif for display, system sans for body. Buttons are 12px-radius rectangles, not pills.
- Keep the eight project docs short and current at each milestone.
- **Phone install = web app on GitHub Pages** (founder's choice, 2026-12-24): https://ijohnso22.github.io/hey-stranger/ , added to the Home Screen like Chuck. Every push to `main` runs `.github/workflows/deploy-web.yml` (tests → `npm run build:pwa` → force-push `preview/` to `gh-pages`). So `main` must always build and pass tests. The site is public; never commit personal data or secrets. Web-app limits: no reminder notifications, contact picker or app lock (native build only).
