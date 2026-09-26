import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

// Offline-first mirror of the per-user stores into `users/{uid}`.
//
// AsyncStorage stays the source of truth. These calls are best-effort and
// swallow their own errors — by the time they run, the local write has
// already succeeded, so a failure here just means "not synced yet".
//
// The cloud copy only ever *wins* in `pullUserData`, and only when the
// local scope has never been written on this device (first sign-in on a
// fresh install). After that it's a one-way push, last-write-wins.

const PULL_TIMEOUT_MS = 6000;

export async function pullUserData(uid) {
  if (!uid) return null;
  try {
    const snap = await Promise.race([
      getDoc(doc(db, 'users', uid)),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('pull timed out')), PULL_TIMEOUT_MS)
      ),
    ]);
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.warn('[cloudMirror] pull failed:', err?.message ?? err);
    return null;
  }
}

export async function pushUserField(uid, field, value) {
  if (!uid) return;
  try {
    await setDoc(
      doc(db, 'users', uid),
      { [field]: value, [`${field}UpdatedAt`]: serverTimestamp() },
      { merge: true }
    );
  } catch (err) {
    console.warn(`[cloudMirror] push "${field}" failed:`, err?.message ?? err);
  }
}
