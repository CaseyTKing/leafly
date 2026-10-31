<div align="center">

# 🌿 Leafly

**Smart plant care made simple.**

A cross-platform plant-care app that tells you exactly when to water each plant — and when to leave it alone.

![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK_54-000020?logo=expo&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%7C_Firestore_%7C_Functions-FFCA28?logo=firebase&logoColor=black)
![Gemini](https://img.shields.io/badge/AI-Google_Gemini-8E75B2?logo=googlegemini&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Jest-C21325?logo=jest&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-iOS_%7C_Android-26a869)

<img src="docs/images/website-index.png" alt="Leafly home page showing the app dashboard" width="900">

</div>

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Plans](#plans)
- [Project status](#project-status)
- [Roadmap](#roadmap)
- [Author](#author)

---

## Overview

Most houseplants die from **watering on a guess**. A fixed schedule ignores the season and the weather, and an overwatered plant wilts just like a thirsty one, so people water it *more*.

Leafly takes the guessing away:

1. **It knows each species' needs.** Add a plant and Leafly pulls its watering interval, light needs, hardiness zone and toxicity from a plant database.
2. **It tracks every plant's watering cycle.** You see what needs water today, what's overdue and what's fine, thirstiest first.
3. **It checks the weather.** Local temperature, humidity and rainfall are factored in.
4. **It can read the soil.** An optional wireless sensor measures moisture at the roots, so "needs water" becomes a measurement instead of a guess.
5. **It answers plant questions.** *Willow*, the built-in AI assistant, deals with yellow leaves, pests and "is this toxic to my cat?"

---

## Features

| | Feature | Details |
|---|---|---|
| 🏠 | **Dashboard** | Today's date, local weather, a *Needs water* list with one-tap **Water** buttons, upcoming waterings and sensor battery status. |
| 🪴 | **My Plants** | Search-to-add from the Perenual species database (care data filled in automatically), grouped by room, with a colour-coded 10-type plant taxonomy. |
| 💧 | **Water Levels** | Soil moisture for every plant, driest first, shown as a percentage or as Dry / Moist / Wet. |
| 📋 | **Plant details** | Per-plant care sheet: moisture, next-water date with overdue warnings, a 14-day care-history chart and a full plant-facts table. |
| 🌦️ | **Weather** | Live conditions from Open-Meteo, based on your device location. |
| 🤖 | **Willow AI assistant** | A plant-care chat built on Google Gemini. It knows your plants by name and politely declines off-topic questions. |
| 🔔 | **Reminders** | Local notifications per plant or as a 9am daily digest, with quiet hours from 10pm to 8am. |
| 🎨 | **Light & dark themes** | A Frutiger-Aero-inspired design with green-tinted glass panels. Switching theme repaints the whole app. |
| 🎓 | **Guided tutorial** | An 8-step walkthrough after sign-up that sets units and preferences along the way. |
| 🔐 | **Accounts** | Firebase email/password auth, sign out, and full account deletion with data clean-up. |

---

## Screenshots

> The companion marketing site (`website/`) uses the same design tokens as the app, ported key for key from `static/styles.js`.

<table>
  <tr>
    <td width="66%"><img src="docs/images/website-plans.png" alt="Leafly plans page"></td>
    <td width="34%" rowspan="2"><img src="docs/images/website-mobile-dark.png" alt="Leafly in dark mode on mobile"></td>
  </tr>
  <tr>
    <td><img src="docs/images/website-products.png" alt="Leafly hardware page"></td>
  </tr>
  <tr>
    <td align="center"><sub>Plans and hardware pages (light theme)</sub></td>
    <td align="center"><sub>Mobile, dark theme</sub></td>
  </tr>
</table>

---

## Architecture

```mermaid
flowchart LR
    subgraph Device["📱 Leafly app (Expo / React Native)"]
        UI[Screens & navigation]
        Stores[Plants & settings stores<br/>AsyncStorage]
        Notif[Local notifications]
    end

    subgraph Firebase["🔥 Firebase (europe-west2)"]
        Auth[Auth]
        FS[(Firestore)]
        CF[Cloud Functions<br/>askWillow · searchPlants · plantDetails]
        SM[[Secret Manager]]
    end

    UI --> Stores
    UI --> Notif
    UI -- sign in --> Auth
    Stores <-- sync --> FS
    UI -- callable --> CF
    CF --> SM
    CF --> Gemini[Google Gemini]
    CF --> Perenual[Perenual plant API]
    UI --> Meteo[Open-Meteo weather]
```

**Security notes**
- API keys for Gemini and Perenual are stored in **Secret Manager**. They never ship in the app bundle, and every third-party call goes through Cloud Functions.
- Every callable function requires a signed-in user and is subject to a **per-user daily quota**.
- Firestore access is locked down by `firestore.rules`. A scheduled function purges expired records, and deleting an account removes the user's data.

---

## Tech stack

| Layer | Technology |
|---|---|
| App | React Native 0.81, Expo SDK 54, React 19 (new architecture) |
| Navigation | React Navigation 7: a stack around a bottom-tab navigator |
| State | React context stores persisted with AsyncStorage, mirrored to Firestore |
| Backend | Firebase Auth, Cloud Firestore, Cloud Functions v2 (Node 22) |
| AI | Google Gemini via `@google/generative-ai` (server-side) |
| Data | Perenual (plant species), Open-Meteo (weather) |
| UI | `react-native-svg`, `lucide-react-native` icons |
| Quality | Jest + React Native Testing Library, ESLint (`eslint-config-expo`) |
| Website | Plain HTML / CSS / JS, no build step |

---

## Getting started

### Prerequisites

- Node.js 22+ and npm
- Xcode (iOS) and/or Android Studio (Android)
- A Firebase project, plus the Firebase CLI (`npm i -g firebase-tools`) for the backend
- API keys for [Perenual](https://perenual.com/docs/api) and [Google Gemini](https://ai.google.dev/)

### 1. Install

```sh
git clone https://github.com/CaseyTKing/leafly.git
cd leafly
npm install
```

### 2. Configure the backend

```sh
cd functions && npm install && cd ..
firebase functions:secrets:set GEMINI_KEY
firebase functions:secrets:set PERENUAL_KEY
firebase deploy --only functions,firestore:rules
```

### 3. Run the app

Leafly uses a custom dev client, not Expo Go, because it relies on native modules.

```sh
npm run ios       # build & run on iOS simulator / device
npm run android   # build & run on Android emulator / device
npm start         # start Metro for an existing dev build
```

### 4. Run the website (optional)

```sh
npx serve website
# or
python3 -m http.server 8080 --directory website
```

---

## Project structure

```
leafly/
├── App.js              # Root navigation (stack + bottom tabs)
├── screens/            # Welcome, LogIn, SignUp, Dashboard, Plants, Water,
│                       # Details, Weather, Shop, Settings
├── static/             # Core logic: stores, watering rules, sync, reminders,
│                       # theme/styles, Willow assistant, weather hooks
├── functions/          # Firebase Cloud Functions (Gemini & Perenual proxy,
│                       # quotas, bug reports, scheduled clean-up)
├── __tests__/          # Jest test suites
├── test-utils/         # Test helpers and mocks
├── website/            # Static marketing + account demo site
├── scripts/            # Build helpers (e.g. legal pages)
├── firestore.rules     # Firestore security rules
└── docs/images/        # README images
```

---

## Testing

```sh
npm test        # run the Jest suite
npm run lint    # ESLint
```

The suite covers the watering logic, stores, sync, reminders, auth error handling and the main screens.

---

## Plans

| | 🌱 Sprout | 🌳 Grove | 🌲 Canopy |
|---|:---:|:---:|:---:|
| Price | Free | £3.99 / mo | £7.99 / mo |
| Plants tracked | Up to 3 | Unlimited | Unlimited |
| Reminders, weather, species data | ✅ | ✅ | ✅ |
| Sensors paired | 1 | Unlimited | Unlimited |
| Live sensor sync & care history | — | ✅ | ✅ |
| Room dashboards & AI diagnostics | — | — | ✅ |

> Billing is **not live**. Choosing a plan in the app is a labelled demo, and no payment is taken.

---

## Project status

Leafly is an **early-stage independent project**.

| ✅ Working | 🧪 Demo / placeholder |
|---|---|
| Firebase auth & account deletion | Soil-moisture and sensor-battery readings (simulated) |
| Plant search, add, water, move, persistence | 14-day care-history data (simulated) |
| Weather from device location | Subscriptions and store checkout |
| Willow AI assistant | Website account page (browser-only demo) |
| Themes, units, reminders, tutorial | |

---

## Roadmap

- [ ] Leafly Moisture Sensor: capacitive probe over Bluetooth LE 5.0, IP67, about 12-month battery
- [ ] BLE pairing and live sensor sync
- [ ] Real billing for Grove and Canopy
- [ ] AI plant-health diagnostics from photos
- [ ] App Store and Google Play release

---

## Author

**Casey A Tarhan-King**, freelance software engineer

[![GitHub](https://img.shields.io/badge/GitHub-CaseyTKing-181717?logo=github)](https://github.com/CaseyTKing)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Casey_Tarhan--King-0A66C2?logo=linkedin)](https://www.linkedin.com/in/casey-tarhan-king/)

<sub>© 2026 Casey A Tarhan-King. All rights reserved.</sub>
