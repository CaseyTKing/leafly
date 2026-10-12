// Grouping plants by location/room for the My Plants screen.
//
// A plant's room is just a free-text `plant.location` string (or null). The
// set of rooms is derived from the plants themselves — no separate store —
// so a room disappears once its last plant leaves it.

export const UNSORTED = '__unsorted__';
export const UNSORTED_LABEL = 'Unsorted';

const norm = loc => (typeof loc === 'string' ? loc.trim() : '');

/** Distinct room names currently in use, A→Z. */
export function getLocations(plants) {
  const seen = new Set();
  plants.forEach(p => {
    const l = norm(p.location);
    if (l) seen.add(l);
  });
  return [...seen].sort((a, b) => a.localeCompare(b));
}

/**
 * Group plants by room. Returns an ordered array of { key, label, plants }:
 * named rooms A→Z first, then the "Unsorted" bucket last (only if non-empty).
 */
export function groupPlantsByLocation(plants) {
  const buckets = new Map();
  plants.forEach(p => {
    const key = norm(p.location) || UNSORTED;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(p);
  });

  const groups = [...buckets.keys()]
    .filter(key => key !== UNSORTED)
    .sort((a, b) => a.localeCompare(b))
    .map(key => ({ key, label: key, plants: buckets.get(key) }));

  if (buckets.has(UNSORTED)) {
    groups.push({ key: UNSORTED, label: UNSORTED_LABEL, plants: buckets.get(UNSORTED) });
  }
  return groups;
}

/**
 * The Dashboard's All / Indoor / Outdoor view (settings.defaultFilter).
 * Plants whose indoor status is unknown (`null`) only appear under All.
 */
export function filterByIndoor(plants, filter) {
  if (filter === 'indoor') return plants.filter(p => p.indoor === true);
  if (filter === 'outdoor') return plants.filter(p => p.indoor === false);
  return plants;
}
