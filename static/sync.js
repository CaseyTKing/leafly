// Merge rules for the Firestore mirror (see cloudMirror.js). Pure functions,
// so they're unit-testable without Firebase.
//
// Plants merge per plant, last-writer-wins: every local change stamps the
// plant with `updatedAt` (ms), and when the device and the cloud disagree
// about a plant, the newer stamp wins. Deletions are kept as tombstones
// (`deleted: { [plantId]: ms }`) so a plant removed on one device isn't
// resurrected by another device that still has it. A tie goes to the cloud
// copy, so every device converges on the same answer.
//
// Settings are one small object, so they merge whole: newer `updatedAt` wins.

export const EMPTY_PLANTS_STATE = Object.freeze({ plants: [], deleted: {} });

const stamp = v => (typeof v?.updatedAt === 'number' ? v.updatedAt : 0);
const isObject = v => v != null && typeof v === 'object' && !Array.isArray(v);

// JSON with object keys sorted — Firestore doesn't preserve map key order,
// so plain JSON.stringify would call identical plants "different".
const canonical = v =>
  JSON.stringify(v, (_k, val) =>
    isObject(val)
      ? Object.fromEntries(Object.keys(val).sort().map(k => [k, val[k]]))
      : val
  );

/**
 * Normalise a stored plants value into `{ plants, deleted }`. Accepts the
 * current shape and the pre-sync plain array. Returns null if unusable.
 */
export function toPlantsState(value) {
  if (Array.isArray(value)) return { plants: value, deleted: {} };
  if (isObject(value) && Array.isArray(value.plants)) {
    return { plants: value.plants, deleted: isObject(value.deleted) ? value.deleted : {} };
  }
  return null;
}

/** The plants state held in a `users/{uid}` doc, or null if it has none. */
export function plantsStateFromDoc(data) {
  if (!isObject(data) || !Array.isArray(data.plants)) return null;
  return { plants: data.plants, deleted: isObject(data.plantsDeleted) ? data.plantsDeleted : {} };
}

/**
 * Merge two plant states. Keeps `local`'s order, then appends plants only
 * the remote side has. `remote` may be null (nothing in the cloud yet).
 */
export function mergePlantStates(local, remote) {
  if (!remote) return local;

  const deleted = { ...remote.deleted };
  Object.entries(local.deleted).forEach(([id, t]) => {
    deleted[id] = Math.max(deleted[id] ?? 0, t);
  });

  const remoteById = new Map(remote.plants.map(p => [p.id, p]));
  const seen = new Set();
  const plants = [];
  local.plants.forEach(p => {
    const r = remoteById.get(p.id);
    plants.push(r && stamp(r) >= stamp(p) ? r : p);
    seen.add(p.id);
  });
  remote.plants.forEach(p => {
    if (!seen.has(p.id)) plants.push(p);
  });

  return {
    plants: plants.filter(p => !(p.id in deleted) || stamp(p) > deleted[p.id]),
    deleted,
  };
}

// Order-insensitive deep equality for two plant states.
export function samePlantsState(a, b) {
  if (a === b) return true;
  if (!a || !b || a.plants.length !== b.plants.length) return false;
  const byId = new Map(b.plants.map(p => [p.id, canonical(p)]));
  return a.plants.every(p => byId.get(p.id) === canonical(p)) && canonical(a.deleted) === canonical(b.deleted);
}

/** Whole-object last-writer-wins for settings; a tie goes to the cloud. */
export function mergeSettings(local, remote) {
  if (!isObject(remote)) return local;
  return stamp(remote) >= stamp(local) ? remote : local;
}

export function sameSettings(a, b) {
  return a === b || canonical(a) === canonical(b);
}
