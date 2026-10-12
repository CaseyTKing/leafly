# Leafly website

Marketing + account site for the Leafly app and hardware. Plain static
HTML/CSS/JS — no build step, no framework.

```
website/
├── index.html        Home — app + hardware overview, how it works, plans teaser
├── products.html     Hardware — the moisture sensor, accessories, specs, "how it works"
├── plans.html        Plans — Sprout / Grove / Canopy, comparison table, FAQ
├── account.html      Account demo — clearly labelled pretend log in / sign up + manage plan, email, password, preferences
└── assets/
    ├── theme.css     Frutiger-Aero theme, ported key-for-key from the app's static/styles.js
    └── app.js        Theme toggle, mobile nav, and the demo account
```

## Run it

Any static file server works. From the repo root:

```sh
npx serve website
# or
python3 -m http.server 8080 --directory website
```

Then open <http://localhost:8080>.

Opening the files directly with `file://` mostly works too, but a server is
recommended so relative links and `localStorage` behave normally.

## Deploy

Upload the `website/` folder to any static host (Netlify, Vercel, GitHub
Pages, Firebase Hosting, Cloudflare Pages). There is nothing to compile.

## Theming

`assets/theme.css` mirrors the app palette from `static/styles.js`:

- Light + dark palettes as CSS custom properties, kept key-for-key with the app.
- Dark applies on `:root[data-theme="dark"]` (explicit) and via
  `prefers-color-scheme` when the visitor hasn't chosen.
- The header toggle stores the choice in `localStorage` under `leafly:theme`.
- Translucent green-tinted "glass" panels (`.glass`), a bright top edge, and the
  decorative blurred backdrop orbs (`.aero-backdrop`) match `static/aeroBackdrop.js`.

## The demo account

`account.html` is a **local demo** — there is no server and no real
authentication. A pretend session is stored in `localStorage` under
`leafly:demo-account` (email, display name, plan, preferences) and every action
mirrors the app:

- Log in / sign up (any valid email + a 6+ char password). The form is
  labelled as a demo throughout and tells visitors not to use their real
  email or password; the fields turn off browser autofill so password
  managers don't offer or save real credentials.
- Change plan — Sprout / Grove / Canopy, same data as `static/shop.js`
- Change email / change password
- Sign out, delete account
- Preferences — temperature unit, moisture display, watering & sensor alerts
  (mirrors the app's Settings → Measurements / Notifications)

To wire this to the real Leafly Firebase project later, replace the
`loadAccount` / `saveAccount` helpers in `assets/app.js` with the Firebase Web
SDK (`firebase/auth`), loaded from `https://www.gstatic.com/firebasejs/…`, using
the same config as `static/firebase.js`.

## Notes

- Prices, product copy and specs are placeholders that expand on
  `static/shop.js`. The store and hardware aren't live.
- Icons are inline SVG in the lucide style, matching the app's `lucide-react-native`.
