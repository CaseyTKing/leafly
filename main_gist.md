# Leafly — main gist

> Context file for the Leafly app, hardware, and website. Written 2026-09-05.
> Use this to get up to speed on what Leafly is, what it does, and how it's built.

---

## What is Leafly

Leafly is a **smart plant-care app** for houseplant owners and home gardeners. It
pairs an app that tracks when each of your plants needs water with an optional
**wireless soil-moisture sensor** that reads the real moisture at the roots.

The tagline used throughout the product is *"Smart plant care made simple."*

Leafly is currently an **early-stage student project** — not a registered
company. The app runs, auth and weather are real, but the hardware, store, and
billing are not live yet (see [Status: real vs placeholder](#status-real-vs-placeholder)).

---

## The problem it solves

Most people kill houseplants by **watering on a guess** — either on a fixed
schedule that ignores the season and the weather, or by poking a finger in the
soil and hoping. Overwatering (root rot) is the most common cause of death, and
it looks exactly like underwatering (a wilting plant), so people respond by
watering *more*.

Leafly addresses this by:

1. **Knowing each species' real needs.** When you add a plant, Leafly pulls its
   watering interval, light needs, hardiness zone and toxicity from a plant
   database so you don't have to research it.
2. **Tracking the watering cycle per plant.** It tells you which plants need
   water *today*, which are overdue, and which are fine — sorted thirstiest-first.
3. **Factoring in the weather.** Local temperature, humidity and rain feed into
   the picture (a rainy week means outdoor plants can wait).
4. **Reading the actual soil (with hardware).** The optional sensor measures
   moisture at the roots and syncs it to the app, so "needs water" is a
   measurement, not a guess.
5. **Answering plant questions.** *Willow*, the built-in AI assistant, handles
   the "why are the leaves yellow / what's this bug / is this toxic to my cat"
   questions that would otherwise send you to a forum.

---

## How it works (the model)

| Layer | Role |
| --- | --- |
| **App** (iOS / Android, free) | The brain. Species data, watering schedule, reminders, weather, care history, the plant collection, and Willow. Works with zero hardware. |
| **Sensor** (optional, one per plant) | A sealed capacitive probe. Push it into the soil, pair it once over Bluetooth LE, and it reports moisture + soil temperature every 15 minutes. |
| **Subscription** (optional) | Free tier covers a few plants. Paid tiers unlock unlimited plants, continuous multi-sensor sync, and deeper insight. |

---

## Core app features

Organised by screen. The app opens on **Welcome → Log in / Sign up → the tab
bar**, whose tabs are:

### Dashboard (tab label "Home")
The daily driver. Shows:
- **Today's date** and an **"Ask Willow"** button (top-right) — opens the AI assistant.
- **Weather card** — current temperature, humidity, rain, wind for your location.
- **Needs water (n)** — plants that are overdue or due today, thirstiest first,
  each with its own one-tap **Water** button.
- **Coming up** — the next few plants approaching their watering day.
- **Sensor batteries** — battery + signal for each paired sensor, low ones flagged.

### My Plants
Your collection, **grouped by room**.
- **Search-to-add**: type a species name, pick from live results (Perenual plant
  database), and Leafly fills in watering interval, sunlight, hardiness, life
  cycle and toxicity automatically.
- **Rooms**: each plant has a free-text location ("Living room", "Kitchen
  windowsill", "Garden"). Rooms are derived from the plants themselves; the list
  groups by room with an "Unsorted" bucket last. A pin button on each row opens a
  picker to move it.
- A colour-coded **legend** of plant types (tree, shrub, herb, flower, succulent,
  fern, vine, grass, vegetable, fruit), each with its own Lucide icon.

### Water Levels
A single list of every plant's current **soil moisture**, driest first, shown as
a bar + value. Respects the user's *Percent* vs *Dry / Moist / Wet* setting.
(Currently demo readings — no hardware.)

### Shop
- **Your subscription** card — current plan, its price and features, and a
  "Change plan" button that opens the plan picker (Sprout / Grove / Canopy).
- **Store** — placeholder product cards (sensor, 3-pack, grow light, annual plan).
  Tapping one shows a "Coming soon" alert.

### Settings
- **Account** — change email / password (stubbed), **sign out** and **delete
  account** (both real Firebase calls).
- **Measurements** — temperature °C/°F, moisture Percent vs band, date format.
- **Notifications** — watering reminders (local notifications, per plant or a
  9am daily digest, quiet hours 10pm–8am respected), sensor/low-battery alerts
  (stored only — needs the hardware). Permission is asked when reminders are
  switched on.
- **Preferences** — light/dark **theme** (fully functional, repaints the app),
  plant sort order, default indoor/outdoor filter, location (postcode).
- **About** — replay the **tutorial**, support links (stubbed).

### Plant details (pushed from any plant row)
Per-plant care sheet: hero (type badge, name, room / type / indoor / care-level
chips), **soil moisture** reading, **watering** status and next-water date (with
an overdue warning), **Care history & trends** chart (Grove+; free users see a
locked preview), and a **Plant facts** table (sunlight, life cycle, hardiness
zone, edible fruit, toxicity to humans/pets, pruning months).

### Weather (pushed from the Dashboard)
A 2×2 grid of current conditions — temp, humidity, rain, wind.

### Tutorial
An 8-step guided walkthrough that fires automatically after signup (or from
Settings → About). Several steps embed the real settings controls so the user
sets their units and preferences during the tour.

---

## Willow — the AI plant assistant

- **Where:** "Ask Willow" pill in the Dashboard header → opens a chat sheet.
- **What:** a chat scoped to plant care only — watering, light, soil, pests,
  disease, propagation, pruning, plant ID, toxicity, plant selection. Off-topic
  questions are politely declined. Answers are short, practical, and plain-text.
- **Context aware:** the user's plant names are passed in so answers can be
  specific ("your Snake Plant likes to dry out fully").
- **Under the hood:** Google Gemini (`gemini-3.6-flash`) via `@google/generative-ai`,
  keyed from `EXPO_PUBLIC_GEMINI_API_KEY`. No key → the modal shows a one-minute
  setup notice instead of the composer; nothing crashes.
- **Not plan-gated** — available on every tier. It is separate from the per-plant
  *"AI plant-health diagnostics"* feature listed under the Canopy plan.

---

## The hardware

### Leafly Moisture Sensor — £24.99
A wireless **capacitive** soil probe. Capacitive (not the cheap two-prong
resistive kind) means nothing metal touches the soil, so it doesn't corrode and
the readings stay accurate for years.

Target specs (pre-production):
- Measures soil moisture + temperature, samples every 15 min, buffers on-device.
- Bluetooth LE 5.0, ~30 m range; syncs to the app whenever the phone is nearby.
- CR2032 coin cell, ~12-month life. IP67 weatherproof (indoor pots and garden
  beds). 120 mm long, 80 mm insertion depth, 18 g.
- The app converts raw capacitance to Dry / Moist / Wet, tuned per species.

### Accessories
| Product | Price | Notes |
| --- | --- | --- |
| Sensor 3-Pack | £64.99 | Three probes, ~£10 saving |
| Clip-On Grow Light | £39.99 | Full-spectrum LED, 3 levels, USB-C, timer |
| Leafly Pro — Annual | £39.99 / yr | 12 months of Grove, two months free |

---

## Plans & pricing

Playful, size-ordered names: a **Sprout** grows into a **Grove** grows into a
**Canopy**.

| | Sprout (Free) | Grove (Pro) — £3.99/mo | Canopy (Max) — £7.99/mo |
| --- | --- | --- | --- |
| Plants tracked | Up to 3 | Unlimited | Unlimited |
| Watering reminders | ✅ | ✅ | ✅ |
| Local weather | ✅ | ✅ | ✅ |
| Species database & facts | ✅ | ✅ | ✅ |
| Light & dark themes | ✅ | ✅ | ✅ |
| Sensors paired | 1 | Unlimited | Unlimited |
| Live sensor sync on dashboard | — | ✅ | ✅ |
| Care history & 14-day trends | — | ✅ | ✅ |
| Priority support | — | ✅ | ✅ |
| Automatic watering schedules | — | — | ✅ |
| Room-by-room dashboards | — | — | ✅ |
| AI plant-health diagnostics | — | — | ✅ |
| Early access to new features | — | — | ✅ |

Annual option: **Leafly Pro — Annual**, £39.99/yr (Grove with two months free).

There is **no billing backend**. In the app, choosing a plan writes
`settings.subscriptionPlan` directly and takes effect immediately — labelled
*"Demo — no payment is taken."*

---

## The website (`website/`)

A standalone marketing + account site — plain HTML/CSS/JS, **no build step**,
separate from the app. Ported the app's theme key-for-key to CSS.

| Page | Purpose |
| --- | --- |
| `index.html` | Home — app + hardware overview, how it works, features, plans teaser |
| `products.html` | Hardware — the sensor, accessories, "how capacitive sensing works", full spec tables |
| `plans.html` | Sprout / Grove / Canopy, comparison table, FAQ |
| `account.html` | Log in / sign up + manage plan, email, password, preferences |

The account page is a **local demo** — no server, no real auth. A pretend
session lives in the browser's `localStorage`. It mirrors the app's account and
settings actions so people can see the shape of it.

Run: `npx serve website` or `python3 -m http.server --directory website`.

---

## Tech stack & architecture

**Framework:** React Native 0.81 / Expo ~54, React 19. iOS + Android; the app has
a native `ios/` project (custom dev client, not Expo Go — it uses native SVG).

**Navigation** (`App.js`): a root **Stack** (`Welcome → Login / Signup → Main`)
wraps a **bottom-tab** navigator (`Dashboard`, `Plants`, `Water`, `Shop`,
`Settings`). `Weather`, `Details` and a legacy `Home` are stack screens on top.

**State — two AsyncStorage-backed context stores:**
- `static/plantsStore.js` → `usePlants()` → `{ plants, hydrated, addPlant,
  removePlant, waterPlant, setPlantLocation }`. Key `@leafly:plants`. Seeded with
  4 starter plants (`static/seedPlants.js`).
- `static/settingsStore.js` → `useSettings()` → `{ settings, setSetting,
  setSettings, hydrated, theme, colors, styles }` plus `useStyles()` /
  `useThemeColors()`. Key `@leafly:settings`. Also holds the tutorial state.

**Auth:** Firebase Auth (email/password) with AsyncStorage persistence
(`static/firebase.js`, project `leafly-473cf`). Signup also writes a
`users/{uid}` doc to Firestore. Login/Signup screens have a **"Developer: Skip"**
button that jumps straight into the tabs.

**External services:**
| Service | Used for | Key |
| --- | --- | --- |
| Perenual API v2 | Plant species search & details | `EXPO_PUBLIC_PERENUAL_API_KEY` |
| Open-Meteo | Current weather (with `expo-location`, fallback coords) | none |
| Google Gemini (`@google/generative-ai`) | Willow assistant | `EXPO_PUBLIC_GEMINI_API_KEY` |
| Firebase | Auth + Firestore | in `static/firebase.js` |

**Key modules:**
- `static/watering.js` — `getWateringStatus(plant)` / `sortByThirst()`. States:
  `unknown`, `overdue`, `today`, `soon` (≤2 days), `ok`.
- `static/sensors.js` — **fake** sensor telemetry, hashed deterministically from
  plant id (battery 6–99 %, signal, moisture 4–99 %). Battery bands: critical
  ≤15 %, low ≤35 %. Moisture bands: dry ≤30 %, moist ≤70 %, wet >70 %.
- `static/careHistory.js` / `static/careChart.js` — **fake** deterministic 14-day
  moisture/watering series + an SVG chart. Plan-gated (Grove+).
- `static/plantGroups.js` — room grouping for My Plants.
- `static/plantType.js` — the 10-type taxonomy, each with a Lucide icon + colour.
- `static/plantAI.js` / `static/plantAssistant.js` — Willow.
- `static/shop.js` — `PLANS`, `PLAN_IDS`, `getPlan()`, `TEST_PRODUCTS`.

**Icons:** `lucide-react-native` everywhere (no emoji). **No test suite.**

**Convention:** every code change is logged to the Obsidian vault changelog at
`/Users/casey/Documents/Plsnt app brain/Changelog.md` (newest first: what
changed, why, timestamp).

---

## Design language

A **Frutiger-Aero-ish** treatment: translucent **green-tinted glass** panels
sitting over a soft **sky-meadow** background, edged with a bright highlight
along the top and floated on a wide diffuse shadow. Decorative oversized,
low-opacity blurred discs ("orbs") bleed off the screen edges for ambient wash.

Two palettes, kept key-for-key, defined as tokens in `static/styles.js`
(`PALETTES` + `makeStyles(colors)`):
- **Light** — background `#d3ecdd`, accent `#26a869`, heading `#136043`.
- **Dark** — deep teal ground `#08201e`, aqua-tinted glass, spring-green accent
  `#26cf8b`, poppy warn/danger.

The theme is a real user setting; changing it repaints the whole app (screens
call `useStyles()` / `useThemeColors()`, and React Navigation's theme +
status-bar follow).

---

## Data model — the plant object

```
{
  id, speciesId,
  name, type,              // type ∈ tree|shrub|herb|flower|succulent|fern|vine|grass|vegetable|fruit
  location,                // free-text room, or null
  wateringLabel,           // "Frequent" | "Average" | "Minimum" | ...
  wateringIntervalDays,    // number, or null
  sunlight,                // string[]
  lastWateredAt,           // ISO string, or null
  cycle,                   // "Perennial" | "Annual" | ...
  hardinessMin, hardinessMax,
  indoor,                  // bool | null
  edibleFruit,
  poisonousToHumans, poisonousToPets,
  careLevel,               // "Easy" | "Moderate" | ...
  pruningMonths            // string[]
}
```

---

## Status: real vs placeholder

**Working for real:**
- Firebase email/password auth + `users/{uid}` Firestore doc on signup.
- The plant collection: add (via Perenual search), water, move to a room,
  persistence. 4 seed plants on first launch.
- Weather (Open-Meteo + device location).
- Willow (needs a Gemini API key).
- Theme, measurement units, sort order, default filter — all functional.
- Sign out / delete account.

**Demo / placeholder (clearly labelled in-app):**
- **All soil-moisture and sensor-battery readings** — no hardware exists;
  numbers are synthesised deterministically from the plant id.
- **Care history chart** — synthetic 14-day series.
- **Subscriptions** — no payments; plan is a local setting.
- **Store products** — placeholder catalogue, "Coming soon" alerts.
- Settings stubs: change email/password, FAQ, report a bug, privacy policy,
  terms of service.
- **Website account page** — browser-only demo, no real auth.

---

## Roadmap / not yet built

- Real moisture-sensor hardware + Bluetooth pairing and sync.
- A real store and billing backend.
- Sensor alerts (needs the hardware). Server-sent push notifications.
- Automatic watering schedules, room-by-room dashboards, AI plant-health
  diagnostics (the Canopy-tier features).
- Shared households / multi-user.
- App Store & Google Play release.

---

## Glossary

| Term | Meaning |
| --- | --- |
| **Willow** | The in-app AI plant assistant (Dashboard → "Ask Willow"). |
| **Sprout / Grove / Canopy** | The Free / Pro / Max subscription tiers. |
| **Room** | A plant's free-text location; My Plants groups by it. |
| **Frutiger Aero** | The visual style — glossy translucent green glass over a meadow-sky wash. |
| **Perenual** | Third-party plant species database powering search-to-add. |
| **Open-Meteo** | Free weather API used for current conditions. |
| **Dashboard / "Home"** | The post-login landing screen (tab labelled "Home"). |
