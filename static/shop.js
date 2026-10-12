import { Droplets, RadioTower, Sun, Sparkles } from 'lucide-react-native';

// Subscription tiers + store catalogue for the Shop screen.
//
// No real billing / commerce backend yet. The active plan is just
// `settings.subscriptionPlan` (default 'free') — the plan picker on the Shop
// screen writes straight to it, no payment taken. The products below are
// placeholders so the screen has something to render; real SKUs, pricing and
// imagery land closer to launch.

// Playful, size-ordered names: a Sprout grows into a Grove grows into a Canopy.
export const PLANS = {
  free: {
    id: 'free',
    tier: 'Free',
    name: 'Sprout',
    price: 'Free',
    tagline: 'Everything you need to keep a handful of plants happy.',
    features: [
      'Track up to 3 plants',
      'Watering reminders',
      'Local weather',
    ],
  },
  pro: {
    id: 'pro',
    tier: 'Pro',
    name: 'Grove',
    price: '£3.99 / mo',
    tagline: 'For collectors — unlimited plants and live sensor sync.',
    features: [
      'Unlimited plants',
      'Live moisture-sensor sync',
      'Care history & trends',
      'Priority support',
    ],
  },
  max: {
    id: 'max',
    tier: 'Max',
    name: 'Canopy',
    price: '£7.99 / mo',
    tagline: 'The whole indoor jungle — every sensor, every insight.',
    features: [
      'Everything in Grove',
      'Automatic watering schedules',
      'Room-by-room dashboards',
      'AI plant-health diagnostics',
      'Early access to new features',
    ],
  },
};

// Display / selection order.
export const PLAN_IDS = ['free', 'pro', 'max'];

export function getPlan(id) {
  return PLANS[id] ?? PLANS.free;
}

// What each plan unlocks. Every plan check in the app goes through the
// helpers below, so when billing exists and the plan comes from a
// server-written entitlement (see AUDIT.md H1) only the caller's plan id
// source changes. Until then the plan is `settings.subscriptionPlan`, which
// testers can switch freely in the Shop (test mode, no payment).
const LIMITS = {
  free: { maxPlants: 3, careHistory: false },
  pro: { maxPlants: Infinity, careHistory: true },
  max: { maxPlants: Infinity, careHistory: true },
};

export const planLimits = planId => LIMITS[getPlan(planId).id];
export const canAddPlant = (plants, planId) => plants.length < planLimits(planId).maxPlants;
export const hasCareHistory = planId => planLimits(planId).careHistory;

// Shown wherever a plan can be changed while there's no billing.
export const TEST_MODE_NOTE =
  'Test mode: while Leafly is in testing you can switch plans freely. No payment is taken.';

// Placeholder store items. Swap these out for the real catalogue nearer launch.
export const TEST_PRODUCTS = [
  {
    id: 'moisture-sensor',
    name: 'Leafly Moisture Sensor',
    blurb: 'Wireless soil-moisture probe, pairs over Bluetooth.',
    price: '£24.99',
    icon: Droplets,
  },
  {
    id: 'sensor-3-pack',
    name: 'Sensor 3-Pack',
    blurb: 'Three probes for a whole windowsill.',
    price: '£64.99',
    icon: RadioTower,
  },
  {
    id: 'grow-light',
    name: 'Clip-On Grow Light',
    blurb: 'Full-spectrum LED for the darker months.',
    price: '£39.99',
    icon: Sun,
  },
  {
    id: 'pro-annual',
    name: 'Leafly Pro — Annual',
    blurb: '12 months of Pro, two months free.',
    price: '£39.99 / yr',
    icon: Sparkles,
  },
];
