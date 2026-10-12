import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { logError } from './log';
import {
  mergePlantStates,
  plantsStateFromDoc,
  samePlantsState,
  mergeSettings,
  sameSettings,
} from './sync';

// Offline-first mirror of the per-user stores into `users/{uid}`.
//
// AsyncStorage holds the device's copy; Firestore holds the shared copy.
// Every sync is one transaction that reads the cloud doc, merges it with the
// device's copy (rules in sync.js) and writes the result back only if the
// cloud copy changed. Pushing therefore can't erase another device's work,
// and the merged value is returned so the device picks up the cloud's
// changes in the same round trip.
//
// Results are `{ ok: true, data }` or `{ ok: false }`. `ok: false` means the
// cloud couldn't be reached (offline, timeout, rules denial) — NOT "no data"
// — so callers must never treat it as an empty account.

const SYNC_TIMEOUT_MS = 6000;

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Firestore rejects `undefined` field values; JSON round-tripping drops them.
const clean = v => JSON.parse(JSON.stringify(v));

// Accounts being deleted. Syncs for these uids are refused, so a sync that
// was already queued can't re-create `users/{uid}` after it's deleted. The
// check runs inside the transaction, which Firestore re-runs if the doc
// changes underneath it, so an in-flight sync is stopped too.
const suspended = new Set();
export const suspendSync = uid => suspended.add(uid);
export const resumeSync = uid => suspended.delete(uid);

async function syncField(uid, label, reconcile) {
  if (!uid || suspended.has(uid)) return { ok: false };
  try {
    const data = await withTimeout(
      runTransaction(db, async tx => {
        if (suspended.has(uid)) throw new Error('sync suspended (account being deleted)');
        const ref = doc(db, 'users', uid);
        const snap = await tx.get(ref);
        const { merged, fields } = reconcile(snap.exists() ? snap.data() : null);
        if (fields) tx.set(ref, fields, { merge: true });
        return merged;
      }),
      SYNC_TIMEOUT_MS,
      `${label} sync`
    );
    return { ok: true, data };
  } catch (err) {
    logError(`cloudMirror ${label} sync`, err);
    return { ok: false };
  }
}

/** Merge this device's `{ plants, deleted }` with the cloud copy. */
export function syncPlants(uid, local) {
  return syncField(uid, 'plants', docData => {
    const remote = plantsStateFromDoc(docData);
    const merged = clean(mergePlantStates(local, remote));
    const changed = !remote || !samePlantsState(merged, remote);
    return {
      merged,
      fields: changed
        ? { plants: merged.plants, plantsDeleted: merged.deleted, plantsUpdatedAt: serverTimestamp() }
        : null,
    };
  });
}

/** Merge this device's settings object with the cloud copy. */
export function syncSettings(uid, local) {
  return syncField(uid, 'settings', docData => {
    const remote = docData?.settings ?? null;
    const merged = clean(mergeSettings(local, remote));
    const changed = !remote || !sameSettings(merged, remote);
    return {
      merged,
      fields: changed ? { settings: merged, settingsUpdatedAt: serverTimestamp() } : null,
    };
  });
}
