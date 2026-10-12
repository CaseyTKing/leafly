import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmailAuthProvider, reauthenticateWithCredential, deleteUser } from 'firebase/auth';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { suspendSync, resumeSync } from './cloudMirror';
import { userScopeKeys } from './userScope';

/**
 * Permanently delete the signed-in user: cloud data, auth account, and this
 * device's cached copy, in that order.
 *
 * Firebase only lets a recently signed-in user delete their account, so we
 * re-authenticate with their password FIRST. If that fails nothing has been
 * touched. Cloud sync for the uid is paused before the doc is deleted, so a
 * queued sync can't re-create it.
 *
 * Resolves to { ok: true } or { ok: false, step, code } where step is
 * 'reauth' | 'data' | 'account'.
 */
export async function deleteAccount(user, password) {
  const { uid } = user;

  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } catch (err) {
    return { ok: false, step: 'reauth', code: err?.code };
  }

  suspendSync(uid);
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    resumeSync(uid);
    return { ok: false, step: 'data', code: err?.code };
  }

  try {
    await deleteUser(user);
  } catch (err) {
    // Rare right after a fresh re-auth. Resuming sync lets the device's
    // copy restore the cloud backup on the next change.
    resumeSync(uid);
    return { ok: false, step: 'account', code: err?.code };
  }

  await AsyncStorage.multiRemove(userScopeKeys(uid)).catch(() => {});
  return { ok: true };
}
