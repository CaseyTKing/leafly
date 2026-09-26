# Leafly — code review & TODO

> Review of the app source (`App.js`, `screens/`, `static/`) as of 2026-09-06.
> Website not reviewed. Companion to [[main_gist]].

**Biggest structural call:** decide now whether Firestore is the source of truth
or just an auth store. Everything in "Data & accounts" below follows from that.

---

## Must fix

### Data & accounts

- [ ] **Nothing syncs.** Signup writes `users/{uid}` with `plants: []` and nothing
  ever reads or updates it. All plant data lives in AsyncStorage on-device.
  Reinstall = total data loss, no cross-device support.
- [ ] **Storage keys aren't per-user.** `@leafly:plants` and `@leafly:settings` are
  global, so signing out and in as another account inherits the previous user's
  collection. Namespace by uid, clear on sign out.
- [ ] **No auth gate.** `App.js` always starts at `Welcome` and never checks
  `onAuthStateChanged`, so a persisted Firebase session still has to log in every
  launch.
- [ ] **Delete account** calls `deleteUser` and leaves the Firestore doc and all
  local data behind.

### Security

- [x] **`Developer: Skip` ships in production** on both auth screens
  (`screens/logIn.js`, `screens/signUp.js`). Wrap in `__DEV__`. ✅ 2026-09-26
- [ ] **`EXPO_PUBLIC_` keys are baked into the bundle** and trivially extractable.
  Perenual and Gemini both need proxying through a Cloud Function before any
  public release.
- [ ] **Confirm Firestore rules** restrict `users/{uid}` to the owner. The web API
  key in `static/firebase.js` is fine; open rules are not.

### Logic bugs

- [ ] **`parseWateringDays` ignores units** (`static/perenual.js`). A benchmark of
  "1-2 weeks" becomes 2 days, not 10. Parse the unit before averaging.
- [ ] **New plants get `lastWateredAt: new Date()`** (`screens/plants.js`), so the
  app claims you watered a plant you just added. Should be `null` —
  `getWateringStatus` already handles that as `unknown`.
- [ ] **No way to delete a plant.** `removePlant` exists in `static/plantsStore.js`;
  no screen calls it.
- [ ] **Free-tier limits are advertised but not enforced.** No 3-plant cap, no
  1-sensor cap. Care history is the only actually gated feature.

### Documentation

- [ ] **Comment the code.** Coverage is uneven — `static/` mostly explains *why*
  (`perenual.js`, `useWeather.js`, `settingsStore.js` are good), the screens are
  thin. Priorities:
  - `screens/dashboard.js` — the `useMemo` filter/sort pipeline and `orderEntries`.
  - `screens/plants.js` — the debounce + `AbortController` search effect, and the
    plant object assembled in `handleSelectPlant`.
  - `screens/details.js` — why `CareHistoryCard` is plan-gated.
  - `screens/settings.js` — the recent-sign-in requirement behind the
    delete-account catch block.
  - `static/watering.js` — document the `sortKey` convention (lower = thirstier,
    `0.5` for unknown).
  - JSDoc on every exported function in `static/`; only `askPlantAI` and
    `getWateringStatus` have it.
  - Replace the syntax-explaining inline notes in `logIn.js` / `signUp.js` (e.g.
    `//Stores users data, starts empty hence the ('')`) with ones that explain
    intent.

---

## Should fix

- [ ] **Weather fetches once per app session** (`static/useWeather.js` — module-level
  cache, no TTL, no pull-to-refresh).
- [ ] **Fallback coords are the Googleplex** (37.42, -122.08). A UK user who denies
  location gets California weather.
- [ ] **`settings.location` is collected, labelled "for hardiness & weather", and
  used by neither.**
- [ ] **Details takes the whole plant object through nav params** — a stale snapshot,
  and RN warns on non-serialisable params. Pass the id, select from the store.
- [ ] **Nested VirtualizedList**: `FlatList` inside `ScrollView` in `screens/plants.js`.
  Room lists are `.map()` in a ScrollView too — won't scale past a few dozen plants.
- [ ] **Drop unused deps**: `openai` (Willow uses Gemini) and `dotenv`. Also unused
  `StyleSheet` imports in both auth screens.
- [ ] **Strip the six `console.log` calls in `screens/signUp.js`** — one prints the uid.
- [ ] **Add forgot-password** (`sendPasswordResetEmail`) and email verification.
- [ ] **No error boundary.** Any render throw is a white screen.
- [ ] **Accessibility is thin** — the pin/move button is icon-only; battery and
  moisture state are conveyed by colour alone.
- [ ] **No tests.** `static/watering.js`, `parseWateringDays` and the `sensors.js`
  bands are pure functions — cheap to cover.
- [ ] **`support@example.com`** is still the contact address in `screens/settings.js`.
- [ ] **Verify `gemini-3.6-flash`** is still live (`static/plantAI.js`).

---

## Worth adding

- [ ] **Notification delivery** (`expo-notifications`). Toggles are stored but nothing
  is scheduled — biggest gap between promise and reality.
- [ ] **Plant photos.** Biggest perceived-value win for the effort, and it makes the
  collection feel like yours.
- [ ] **Real watering history.** `lastWateredAt` is already stamped — keep an array
  and retire the synthetic chart in `static/careHistory.js`.
- [ ] **Seasonal interval adjustment** (less water in winter). Cheap, genuinely
  useful, differentiating.
- [ ] **Rain-aware outdoor plants.** `precipitation` already comes from Open-Meteo and
  `indoor` is stored per plant.
- [ ] **Give Willow more context.** It currently gets only names — pass watering
  status, room, last watered, species facts.
- [ ] **Persist Willow conversations.**
- [ ] **Plant ID from photo** — the Gemini SDK is already a dependency.
- [ ] Snooze / skip a watering.
- [ ] Repotting and fertilising schedules.
- [ ] Data export.
