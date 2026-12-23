# Hey Stranger — Research Findings

_Researched 2026-12-23. Slogan: "Life gets busy. Stay connected."_

**How to read this.** **Verified** = stated in a source retrieved this session. **Assumption** = inference or prior knowledge, not re-checked.
Caveat: this session's network blocked direct page fetches (apps.apple.com, getdex.com, etc.), so "Verified" means read in search-result extracts of the cited page, not the full page. Vendor prices conflict across sources; re-check each vendor's own pricing page before quoting them publicly. Domain data is the exception: it came straight from the .com registry (RDAP).

---

## 1. Competitors

### 1a. Personal CRMs (professional-networking lean)

| App | Positioning | Price | Common complaints |
|---|---|---|---|
| **Clay → now "Mesh"** | AI "memory extension" for your network; auto-enriched from email/calendar/social | Free to 1,000 contacts; Pro $10/mo annual ($20 monthly); Team $40/seat. **Verified** [me.sh](https://me.sh/compare/mesh-vs-dex), [happenstance](https://happenstance.ai/compare/dex-vs-mesh) | Feels like a memory tool, not a keep-in-touch habit; needs account + data integrations. **Verified** [wavecnct](https://wavecnct.com/blogs/personal-crm) |
| **Dex** | Rolodex + keep-in-touch reminders, LinkedIn sync | $12/mo Premium, $20 Professional; no real free plan, 7-day trial. **Verified** [happenstance](https://happenstance.ai/compare/dex-vs-mesh), [Capterra](https://www.capterra.com/p/275020/Dex/) | "Requires a lot of time and effort", weak automation (2021 review, may be dated). **Verified** [substack](https://personalcrm.substack.com/p/top-5-personal-crm-apps-for-2021) |
| **Monica** | Open-source CRM for friends and family; web-first | Self-host free (AGPL); hosted ~$9/mo or $90/yr. **Verified** [monicahq.com/pricing](https://monicahq.com/pricing), [itsfoss](https://itsfoss.com/monica) | No native mobile app, manual data entry. **Assumption** |
| **Covve** | Mobile-only business-contact CRM + card scanner | Free tier; paid reported anywhere from $5 to $12/mo — sources conflict. **Verified (conflict)** [softwaresuggest](https://www.softwaresuggest.com/covve/pricing), [Capterra](https://www.capterra.com/p/255156/Covve/) | Mobile only, no web/desktop; business-flavoured. **Verified** [wavecnct](https://wavecnct.com/blogs/personal-crm) |
| **UpHabit** | Personal CRM with daily habit framing | — | **Reported shut down 9 Apr 2026** after 8+ years, users told to export. Single source, and it is a competitor's marketing page — likely but not corroborated. **Verified (weak)** [contactsplus](https://www.contactsplus.com/uphabit-alternative/) |
| **Fabriq** | "Stay in touch" with your inner circle; closest in spirit to us | Free (150-contact cap reported); $4.99/mo, $39.99/yr. **Verified** [App Store](https://apps.apple.com/us/app/fabriq-stay-in-touch/id1460143202), [itechguides](https://www.itechguides.com/products/fabriq/) | 2.4★ aggregate from 263 ratings; login failures recurring for a year+; glitchy; contacts can't be imported (Sept 2026 Play review). **Verified** [marlvel](https://marlvel.ai/api/llm/apps/health-fitness/fabriq-stay-in-touch), [Google Play](https://play.google.com/store/apps/details?id=com.ourfabriq), [Product Hunt](https://www.producthunt.com/products/fabriq-2/reviews?page=2) |

### 1b. Friendship-reminder apps (our real category)

| App | What it is | Price | Source |
|---|---|---|---|
| **Catchup: Friendship Tracker** | Simple check-in reminders; praised by TechCrunch as a rare one-time-purchase utility | Free + IAP (one-time unlock; exact price not confirmed) | **Verified** [App Store](https://apps.apple.com/app/id6450726946), [TechCrunch](https://techcrunch.com/?p=2583195) |
| **Stay In Touch: Reminders/Notes** | On-device data, no ads | $3.99/mo or **$14.99 lifetime** | **Verified** [App Store](https://apps.apple.com/app/id6809038174) |
| **Dear: Stay in Touch** | Free up to 10 people; Dear+ one-time purchase for unlimited | One-time (price not confirmed) | **Verified** [App Store](https://apps.apple.com/app/id6760280035) |
| **SoonCall** | Suggests who is due for a call by chosen frequency; free tier = 5 people | $2.99/mo or $39.99/yr (sources differ) | **Verified** [androidexperto](https://androidexperto.com/apps/sooncall/) |
| **Hey! – Stay in Touch** | Reminders when it's been too long. **Note the name.** | Free + IAP | **Verified** [App Store](https://apps.apple.com/app/yap/id6738916276) |
| **PersonLog, KeepMeClose, Kinty, Friendzone, Friendo, MemoCue** | Long tail of near-identical "cadence + reminder" indie apps; free tiers of ~5–20 contacts | Free + IAP | **Verified** [App Store search results](https://apps.apple.com/us/app/-/id6757311017) |
| Garden, Queue, Ntwrk, Call Your Friends | No results surfaced in targeted searches | Unknown | **Not verified** — treat as unknown, not as absent |

### 1c. Does anyone do "I have 15 minutes — who should I call?"

**No competitor found does it.** What exists is the inverse: availability *broadcasting*, which needs your friends to install the app too.
- **Commuticate** — you broadcast a 15/30/45/60-min window; friends who are also broadcasting appear in an "Available" tab. Free. **Verified** [App Store](https://apps.apple.com/us/app/commuticate/id6773946609)
- **Sparkii, Callable, CallMe ("Just Call Me"), Open Hours, Kovii** — same two-sided model ("open the app when you have 20 minutes and see who you can call"). **Verified** [Callable](https://apps.apple.com/us/app/callable/id6757115544), [CallMe](https://apps.apple.com/us/app/id6759512338), [Open Hours](https://apps.apple.com/us/app/id1540104215)

None ranks *your own* contacts by fit to a time budget, uses learned call lengths, or builds a multi-call queue. **Verified as "not found" in one targeted search — not proof of absence.**

### 1d. Weaknesses, unmet demand, our differentiation

- **Two camps, a gap between them.** CRMs are heavy, account-bound and priced $10–20/mo for networkers; reminder apps are cheap but interchangeable (cadence → notification → log). **Assumption** drawn from the tables above.
- **Network-effect apps fail solo.** Commuticate-style apps are useless until friends join. "I've Got Time" works single-player from day one. **Assumption.**
- **Reliability is a differentiator in itself.** The closest emotional competitor (Fabriq) is failing on login and import — no account + local-first removes that whole failure class. **Verified** complaints above; conclusion is **Assumption.**
- **Abandonment anxiety is real** (UpHabit gone; reviewers cite prior CRMs "sold and shut down"). Local data + export is a selling point. **Verified** [Product Hunt](https://www.producthunt.com/@kurt_uhlir/reviews)
- **Our moat:** time-budgeted recommendation + queue, learned conversation lengths, "what we last talked about" at the moment of calling. Not found in any competitor.
- **Gap in this research:** no Reddit threads surfaced; complaint evidence is from store/review sites only.

---

## 2. Name check — "Hey Stranger"

**Risk rating: MEDIUM.** Usable for an MVP/TestFlight today; do a proper USPTO search (and ideally a ~$300–1,000 attorney clearance) before spending on brand or marketing. **Assumption** on cost.

- **App stores:** no app named exactly "Hey Stranger" found on App Store or Google Play. **Verified (search, not store query)** [itsallwidgets](https://itsallwidgets.com/hey-stranger) lists a small "Hey stranger" kind-words app of unknown status.
- **Same-category near-name:** "Hey! – Stay in Touch" is a live keep-in-touch reminder app. Not the same mark, but the same shelf. **Verified** [App Store](https://apps.apple.com/app/yap/id6738916276)
- **Search/ASO pollution:** "hey" + "stranger" returns 17+ random-chat apps ("Hey - Live Chat with Stranger", "Strangers", "Stranger Chats"). Expect weaker organic discovery and occasional wrong-category association. **Verified** [App Store](https://apps.apple.com/gr/app/id1599052448), [App Store](https://apps.apple.com/us/app/strangers/id6475710863)
- **Trademarks:** two web searches found **no exact "HEY STRANGER" record** on Justia/USPTO. Nearest: HELLO STRANGER (serial 90636802, filed 2021, non-final action — not registered at last status); WE'RE NOT REALLY STRANGERS (registered; card game/brand); several HEY-formative marks. **Verified** [Justia](https://trademarks.justia.com/906/36/hello-90636802.html), [Justia](https://trademark.justia.com/870/88/we-re-not-really-87088530.html). This was a web search, **not** a USPTO Trademark Search query — classes 9/42/45 are not cleared. An unexamined UK journal entry also surfaced: [UK IPO](https://www.ipo.gov.uk/t-tmj/tm-journals/2025-045/UK00004284150.html).
- **Domains (.com registry RDAP, queried today — Verified):**
  - `heystranger.com` — **taken**, registered 2011, GoDaddy, on parking nameservers (PARKINGCREW) → held by a domain investor; buyable only at a premium. [RDAP](https://rdap.verisign.com/com/v1/domain/heystranger.com)
  - `getheystranger.com` — **taken**, registered 2024-12-26 at Porkbun, Cloudflare DNS, **expires 2026-12-26**. Owner unknown (if it is not the founder's, someone else is using the name). [RDAP](https://rdap.verisign.com/com/v1/domain/getheystranger.com)
  - `heystrangerapp.com` — **taken**, registered 2023-12-04, Amazon/AWS DNS → looks like an active project by a third party. [RDAP](https://rdap.verisign.com/com/v1/domain/heystrangerapp.com)
  - `heystranger.app` — **could not check** (.app registry blocked in this session). Needs a registrar lookup.
- **"Been Awhile" (earlier name):** `beenawhile.com` taken since 2000 and parked for resale ([RDAP](https://rdap.verisign.com/com/v1/domain/beenawhile.com)); also carries the "awhile / a while" spelling ambiguity. Not obviously safer. **Verified** domain; rest **Assumption.**
- **Action:** keep the name in one config constant (already a requirement); founder should confirm whether they own `getheystranger.com`.

---

## 3. Psychology

- **Friendships decay faster than family ties when contact drops.** Roberts & Dunbar (2011), 18-month study of 25 students: friendship emotional intensity was more sensitive than kin to falls in contact frequency and shared activities. Small sample. **Verified** [record](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_887497992), [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3385686)
- **Effort prevents decay; the kind of effort differs.** Roberts & Dunbar (2015, *Human Nature*): decline was mitigated by more investment — contact frequency mattered most for women, shared activities for men. **Verified** [Springer](https://link.springer.com/article/10.1007%2Fs12110-015-9242-7)
- **Friendship costs hours.** Hall (2018): ~50 h acquaintance→casual friend, ~90 h →friend, 200+ h →close friend; only leisure time counts. **Verified** [KU News](https://news.ku.edu/2018/03/06/study-reveals-number-hours-it-takes-make-friend)
- **People underestimate how welcome a reach-out is.** Liu, Rim, Min & Min (JPSP, 2022; 5,900+ participants, preregistered): robust underestimation; the gap is larger when the contact is more surprising and for more distant ties. Limits: positive/neutral relationships, many hypothetical scenarios. **Verified** [PubMed](https://pubmed.ncbi.nlm.nih.gov/35816566/), [APA](https://www.apa.org/news/press/releases/2022/07/friends-enjoy-being-reached)
- **Habits take months, and a missed day is fine.** Lally et al. (2010): mean 66 days to automaticity (range 18–254); missing one opportunity did not materially hurt; ~half hadn't formed the habit by day 84. **Verified** [UCL](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit), [UCL blog](https://blogs.ucl.ac.uk/bsh/2012/06/29/busting-the-21-days-habit-formation-myth/)
- **Notifications are scarce attention.** Median opt-in ≈ 49% iOS / 53% Android (Airship 2025 via TechRT); median direct open rate ≈ 3%; triggered/relevant messages open ~14% vs ~4% generic; ~46 pushes/day per US user (older figure). **Verified, secondary sources** [techrt](https://techrt.com/push-notification-statistics/), [wisernotify](https://wisernotify.com/blog/push-notification-stats/), [Business of Apps](https://www.businessofapps.com/marketplace/push-notifications/research/push-notifications-statistics/). No reliable current figure found for uninstalls caused by notifications.

**Product implications**
1. **Per-relationship cadence defaults: friends shorter than family.** Friends decay faster; suggest e.g. monthly for close friends, longer for kin, and let the user override.
2. **Use the Liu finding as copy at the moment of hesitation** ("They'll appreciate this more than you think") — especially for long-lapsed contacts, where the effect is strongest. This is also the brand's core truth.
3. **No streaks, no guilt.** A missed day doesn't break a habit; show "reconnected with 4 people this month", never a broken chain. Aligns with the "never pressure" rule.
4. **One good notification beats many.** Roughly half of iOS users decline permission and opens are ~3%: ask for permission *after* the user has added people and seen value, default to ≤1 nudge/day, and make each one specific (name + last topic).
5. **Don't depend on notifications.** "I've Got Time" is user-initiated and must work fully with notifications denied.
6. **Count time, not just contact events.** Hall's hours framing supports logging call duration and offering "shared activity" suggestions, not only "call them".

---

## 4. Platform constraints

- **Call/SMS history is off-limits.** Android: Play restricts the SMS and Call Log permission groups to apps that are the default Phone/SMS/Assistant handler; others may not even declare them. **Verified** [Play policy](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en), [Android docs](https://developer.android.com/guide/topics/permissions/default-handlers). iOS: no public API for call or message history exists. **Assumption** (long-standing; not re-verified). → **Interaction logging must be user-confirmed** ("Did you reach Sam? How long?"). We can time the gap between tapping Call and returning to the app as a *suggested* duration only.
- **iOS allows 64 pending local notifications per app** — a hard system limit confirmed by an Apple engineer; eviction behaviour for the modern API is not clearly documented. **Verified** [Apple forums](https://developer.apple.com/forums/thread/811171), [UILocalNotification docs](https://developer.apple.com/documentation/uikit/uilocalnotification.md). → Schedule a rolling window (e.g. next 14–30 nudges), top up on every app open and via background task; never one notification per contact per recurrence.
- **Contacts (iOS 18+).** The system contact picker shows all contacts and needs **no permission prompt**; `ContactAccessButton` grants access to a single contact on tap; limited access still allows the full Contacts API on the chosen subset. **Verified** [Apple docs](https://developer.apple.com/documentation/contacts/accessing-the-contact-store.md), [ContactAccessButton](https://developer.apple.com/documentation/contactsui/contactaccessbutton.md), [WWDC24](https://developer.apple.com/videos/play/wwdc2024/10121/). Known bugs: `.contactAccessPicker` blank sheet on some iOS 26.x devices. **Verified** [Apple forums](https://developer.apple.com/forums/thread/814292). → Default to picker-based "add people one at a time"; treat full-address-book import as optional. How `expo-contacts` maps onto these was **not verified** — check the SDK 58 docs.
- **Notification action buttons** (Call / Text / Snooze from the notification): supported by iOS notification categories and Android actions, exposed in `expo-notifications` categories. **Assumption** — [Expo docs](https://docs.expo.dev/versions/latest/sdk/notifications/). An action can open the dialer; it cannot place a call silently.
- **Expo (project is on SDK 58 / RN 0.88).** Store Expo Go is on SDK 58 until SDK 59 stable (planned early Jan 2027). **Verified** [Expo changelog](https://expo.dev/changelog/sdk-59-beta). In Expo Go: **local notifications work; remote push does not** (since SDK 53) and needs a development build. **Verified** [Expo docs](https://docs.expo.dev/versions/v56.0.0/sdk/notifications.md), [Expo FAQ](https://docs.expo.dev/push-notifications/faq/). Contacts, SQLite, linking (`tel:`/`sms:`) work in Expo Go — **Assumption**. Not in Expo Go: any custom native module (speech recognition, App Intents, CarPlay, widgets, RevenueCat native paywalls).
- **Siri / App Intents.** No first-party Expo API surfaced; requires a native Swift target via a config plugin and a development build. **Assumption** — plan for post-MVP.
- **CarPlay.** Needs an Apple-granted entitlement per category (communication = `com.apple.developer.carplay-communication`), requested via Apple's form; `react-native-carplay` works in the simulator but device/TestFlight builds need the entitlement. **Verified** [Apple](https://developer.apple.com/documentation/carplay/requesting-carplay-entitlements.md), [react-native-carplay](https://github.com/birkir/react-native-carplay/blob/master/CarPlay.md). A reminder app that hands off to the Phone app is unlikely to qualify as a communication app. **Assumption.** → For "Road trip", use Siri/voice + large-button driving UI instead; do not promise CarPlay.
- **Speech-to-text for call notes.** `expo-speech-recognition` wraps `SFSpeechRecognizer` (and Android's recognizer); `requiresOnDeviceRecognition: true` keeps audio off the network where the device supports it; needs mic + speech permission strings and a dev build. **Verified** [GitHub](https://github.com/jamsch/expo-speech-recognition). Recording the call itself is not possible for third-party apps. **Assumption.**

---

## 5. Monetization

**Competitor pricing** (sources in §1)

| App | Free tier | Monthly | Annual | Lifetime |
|---|---|---|---|---|
| Mesh (Clay) | 1,000 contacts | $20 | $120 | — |
| Dex | trial only | $12 | ~40% off | — |
| Monica (hosted) | limited | ~$9 | $90 | — |
| Fabriq | ~150 contacts | $4.99 | $39.99 | — |
| SoonCall | 5 people | $2.99 | $39.99 | — |
| Stay In Touch | yes | $3.99 | — | $14.99 |
| Dear / Catchup | 10 people / yes | — | — | one-time |

**Benchmarks — RevenueCat State of Subscription Apps 2026** (115k+ apps, $16B+). **Verified** [RevenueCat](https://www.revenuecat.com/state-of-subscription-apps-2026/), [9to5Mac](https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/), [TechCrunch](https://techcrunch.com/2026/03/10/ai-powered-apps-struggle-with-long-term-retention-new-report-shows/)
- Median trial-to-paid ≈ 5.6% for non-AI apps (8.5% AI); over half of trial users cancel on day one.
- Hard paywalls convert ~6x freemium, with near-identical retention (27% vs 28%).
- Lower-priced apps retain better (36% vs 23% median) but earn far less per payer.
- ~14,700 new subscription apps launch per month; pre-2020 apps still take 69% of revenue. Median new app earns little — plan for a slow start.
- Exact median price points were not retrieved; category-specific numbers need the full report.

**Recommendation** (Assumption — reasoned from the above)

| | Free | Premium ("Hey Stranger Plus") |
|---|---|---|
| People | up to 10 | unlimited |
| Reminders, logging, last-talked-about notes | ✓ | ✓ |
| "I've Got Time" single best suggestion | ✓ | ✓ |
| "I've Got Time" multi-call queue / road trip, reorder, learned durations | 1 free try | ✓ |
| Life events, widgets, voice notes, backup/export automation, AI conversation prompts | — | ✓ |

- **Price: $3.99/month · $24.99/year (7-day trial) · $59.99 lifetime.**
- Why: the category's consumer ceiling is ~$5/mo (Fabriq, SoonCall, Stay In Touch); $10+ is CRM territory we are not in. Annual at ~48% off monthly steers to the plan that retains. Local-first has near-zero marginal cost, so lifetime is affordable and answers subscription fatigue in a category where one-time pricing is praised — priced at ~2.4 years of annual so it doesn't cannibalise.
- Keep the signature feature's basic form free: it is the marketing. Gate the queue, which is the "wow" for long drives.
- If AI features carry server cost, exclude them from lifetime or cap usage.
- Freemium (not hard paywall) despite the 6x conversion gap: a habit app with no account needs time-to-value before asking for money, and reviews drive this category. Revisit with real data.

---

## 6. Store submission essentials

- **Apple Developer Program: $99/year**, required for TestFlight and App Store. **Assumption** (unchanged for years; not re-verified) — [Apple](https://developer.apple.com/programs/). Expo Go on the founder's iPhone needs no paid account — cheapest way to preview the MVP.
- **Privacy "nutrition label"** answers are mandatory in App Store Connect for every new app and update, and must be kept accurate. **Verified** [Apple](https://developer.apple.com/support/app-privacy-on-the-app-store). Local-first with no analytics can honestly declare "Data Not Collected" — any SDK (analytics, crash reporting, RevenueCat) changes that. **Assumption.**
- **Purpose strings** must say specifically what the app does with the data; restating the resource name is a common 5.1.1 rejection; remove unused API references. **Verified** [App Review 5.1.1](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-purpose-strings). Needed keys: `NSContactsUsageDescription`, `NSFaceIDUsageDescription` (if app lock), `NSMicrophoneUsageDescription` + `NSSpeechRecognitionUsageDescription` (if voice notes). Notifications use the system prompt, no string. **Assumption** on key list. Example: "Hey Stranger uses your contacts so you can pick the people you want to stay in touch with. Nothing leaves your device."
- **A privacy policy URL is required** even when no data is collected. **Assumption.**
- **Google Play:** personal accounts created after 13 Nov 2023 must run a **closed test with ≥12 testers opted in continuously for ≥14 days** before applying for production; no 2026 change found. **Verified** [Play Console Help](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). Organization accounts reportedly exempt (third-party source). Reports of stricter engagement checks are anecdotal. **Verified (weak)** [dev.to](https://dev.to/tizoc_araujo_3cd9fb67191f/google-play-closed-testing-rejected-for-insufficient-engagement-what-that-actually-means-in-2026-ion). One-time $25 registration fee. **Assumption.**
- **Play Data safety form** is mandatory and must match actual behaviour, including third-party SDKs. **Assumption** — [Play Help](https://support.google.com/googleplay/android-developer/answer/10787469).
- **Sequencing:** iOS first (founder's device, no tester quota). Start recruiting 12 Android testers when the iOS beta opens — the 14-day clock is the long pole.

---

## Open items needing a human or a wider network

1. Run "HEY STRANGER" through USPTO Trademark Search directly (classes 9, 42, 45) and EUIPO/UKIPO.
2. Registrar lookup for `heystranger.app`; confirm who owns `getheystranger.com` (expires 2026-12-26).
3. Re-check vendor pricing pages (Covve especially) and Garden / Queue / Ntwrk, which did not surface.
4. Confirm UpHabit's shutdown at uphabit.com.
5. Verify `expo-contacts` picker APIs and notification categories against the SDK 58 docs before building on them.
