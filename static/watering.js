// Shared watering-schedule maths used by the dashboard (and available to
// any other screen that needs to know how thirsty a plant is).

const DAY_MS = 24 * 60 * 60 * 1000;

const plural = n => (Math.abs(n) === 1 ? '' : 's');

/**
 * Work out where a plant sits in its watering cycle.
 * Returns { state, daysUntil, needsWater, label, sortKey }.
 * Lower sortKey = thirstier (sort ascending to put the thirstiest first).
 *
 * States: 'noSchedule' (species has no known interval — we can't say when
 * it needs water, so it never counts as thirsty), 'unwatered' (interval
 * known, never watered in the app — tapping Water starts the cycle),
 * 'overdue', 'today', 'soon' (≤ 2 days), 'ok'.
 */
export function getWateringStatus(plant, now = new Date()) {
  const { lastWateredAt, wateringIntervalDays } = plant ?? {};

  if (!wateringIntervalDays) {
    return {
      state: 'noSchedule',
      daysUntil: null,
      needsWater: false,
      label: 'No watering schedule for this species',
      sortKey: Infinity,
    };
  }

  if (!lastWateredAt) {
    return {
      state: 'unwatered',
      daysUntil: null,
      needsWater: true,
      label: 'Not watered yet — tap Water to start its schedule',
      sortKey: 0.5, // just behind "due today"
    };
  }

  const next = new Date(lastWateredAt);
  next.setDate(next.getDate() + wateringIntervalDays);
  const daysUntil = Math.ceil((next.getTime() - now.getTime()) / DAY_MS);

  if (daysUntil < 0) {
    return {
      state: 'overdue',
      daysUntil,
      needsWater: true,
      label: `Overdue by ${Math.abs(daysUntil)} day${plural(daysUntil)}`,
      sortKey: daysUntil,
    };
  }

  if (daysUntil === 0) {
    return { state: 'today', daysUntil, needsWater: true, label: 'Due today', sortKey: 0 };
  }

  if (daysUntil <= 2) {
    return {
      state: 'soon',
      daysUntil,
      needsWater: false,
      label: `Due in ${daysUntil} day${plural(daysUntil)}`,
      sortKey: daysUntil,
    };
  }

  return {
    state: 'ok',
    daysUntil,
    needsWater: false,
    label: `Water in ${daysUntil} day${plural(daysUntil)}`,
    sortKey: daysUntil,
  };
}

/** Pair each plant with its status and sort thirstiest-first. */
export function sortByThirst(plants, now = new Date()) {
  return plants
    .map(plant => ({ plant, status: getWateringStatus(plant, now) }))
    .sort((a, b) => a.status.sortKey - b.status.sortKey);
}

/**
 * Split sortByThirst() output into the Dashboard's groups: plants that need
 * water now, plants on a schedule that don't yet, and plants with no
 * schedule at all (shown separately so they aren't stuck in "Needs water").
 */
export function splitForDashboard(entries) {
  const thirsty = [];
  const upcoming = [];
  const noSchedule = [];
  entries.forEach(e => {
    if (e.status.state === 'noSchedule') noSchedule.push(e);
    else if (e.status.needsWater) thirsty.push(e);
    else upcoming.push(e);
  });
  return { thirsty, upcoming, noSchedule };
}

// Perenual's `watering_general_benchmark` is `{ value: "7-10", unit: "days" }`
// (value may be a single number or a range, unit may be days/weeks/months).
// Returns the average of the range in days, or null if it can't be read —
// an unknown unit gives null rather than a guess, so the plant shows "set a
// schedule" instead of a wrong interval.
const UNIT_DAYS = { day: 1, days: 1, week: 7, weeks: 7, month: 30, months: 30 };

export function parseWateringDays(benchmark) {
  const nums = String(benchmark?.value ?? '').match(/\d+(\.\d+)?/g)?.map(Number);
  if (!nums?.length) return null;
  const unit = String(benchmark.unit ?? 'days').toLowerCase().trim();
  const multiplier = UNIT_DAYS[unit];
  if (!multiplier) return null;
  const average = nums.reduce((a, b) => a + b, 0) / nums.length;
  return Math.max(1, Math.round(average * multiplier));
}
