// Shared watering-schedule maths used by the dashboard (and available to
// any other screen that needs to know how thirsty a plant is).

const DAY_MS = 24 * 60 * 60 * 1000;

const plural = n => (Math.abs(n) === 1 ? '' : 's');

/**
 * Work out where a plant sits in its watering cycle.
 * Returns { state, daysUntil, needsWater, label, sortKey }.
 * Lower sortKey = thirstier (sort ascending to put the thirstiest first).
 */
export function getWateringStatus(plant, now = new Date()) {
  const { lastWateredAt, wateringIntervalDays } = plant ?? {};

  if (!lastWateredAt || !wateringIntervalDays) {
    return {
      state: 'unknown',
      daysUntil: null,
      needsWater: true,
      label: 'No watering schedule yet',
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
