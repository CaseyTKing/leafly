// Starter plants shown before the user adds their own.
// Watering dates are relative to first launch so the dashboard has
// something realistic to sort. `location` seeds the My Plants room grouping.

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = n => new Date(Date.now() - n * DAY_MS).toISOString();

export const SEED_PLANTS = [
  {
    id: 'stub-1',
    speciesId: 1,
    name: 'Monstera Deliciosa',
    type: 'vine',
    location: 'Living room',
    wateringLabel: 'Average',
    wateringIntervalDays: 7,
    sunlight: ['Part shade', 'Bright indirect light'],
    lastWateredAt: daysAgo(5), // watered 5 days ago
    cycle: 'Perennial',
    hardinessMin: 10,
    hardinessMax: 12,
    indoor: true,
    edibleFruit: false,
    poisonousToHumans: true,
    poisonousToPets: true,
    careLevel: 'Moderate',
    pruningMonths: ['March', 'April'],
  },
  {
    id: 'stub-2',
    speciesId: 2,
    name: 'Snake Plant',
    type: 'succulent',
    location: 'Living room',
    wateringLabel: 'Minimum',
    wateringIntervalDays: 14,
    sunlight: ['Full sun', 'Part shade'],
    lastWateredAt: daysAgo(20), // overdue on purpose
    cycle: 'Perennial',
    hardinessMin: 9,
    hardinessMax: 11,
    indoor: true,
    edibleFruit: false,
    poisonousToHumans: true,
    poisonousToPets: true,
    careLevel: 'Easy',
    pruningMonths: [],
  },
  {
    id: 'stub-3',
    speciesId: 3,
    name: 'Basil',
    type: 'herb',
    location: 'Kitchen windowsill',
    wateringLabel: 'Frequent',
    wateringIntervalDays: 2,
    sunlight: ['Full sun'],
    lastWateredAt: daysAgo(1), // watered yesterday
    cycle: 'Annual',
    hardinessMin: null,
    hardinessMax: null,
    indoor: true,
    edibleFruit: false,
    poisonousToHumans: false,
    poisonousToPets: false,
    careLevel: 'Easy',
    pruningMonths: ['June', 'July', 'August'],
  },
  {
    id: 'stub-4',
    speciesId: 4,
    name: 'Golden Korean Fir',
    type: 'tree',
    location: 'Garden',
    wateringLabel: 'Average',
    wateringIntervalDays: 10,
    sunlight: ['Full sun', 'Part shade'],
    lastWateredAt: null, // simulates "never watered / unknown"
    cycle: 'Perennial',
    hardinessMin: 5,
    hardinessMax: 7,
    indoor: false,
    edibleFruit: false,
    poisonousToHumans: false,
    poisonousToPets: false,
    careLevel: 'Moderate',
    pruningMonths: ['February'],
  },
];
