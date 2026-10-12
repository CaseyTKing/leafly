import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The hydrate → persist → cloud-sync lifecycle shared by plantsStore and
// settingsStore.
//
// - Hydrate: load this user's AsyncStorage key. A signed-in user with no
//   local copy (new install / new phone) waits for the cloud; if the cloud
//   can't be reached they get `emptyValue` — never `anonDefault` (the demo
//   seed data) — and nothing is written locally until either a sync
//   succeeds or they change something, so the next launch pulls again.
// - Persist: every change goes to AsyncStorage (optionally debounced).
// - Sync: changes are merged into Firestore (debounced). The app also
//   syncs on launch, on every return to the foreground, and every 30 s
//   while offline, so other devices' changes arrive without a reinstall.
// - Flush: `flush()` writes and syncs immediately, skipping the debounces.
//   It runs when the app goes to the background (it may be killed there)
//   and is awaited before signing out.
//
// `syncStatus`: 'idle' (signed out) | 'syncing' | 'synced' | 'offline'.

const SYNC_DEBOUNCE_MS = 1500;
const OFFLINE_RETRY_MS = 30000;

export function useSyncedState({
  uid,
  initializing,
  storageKey,
  legacyKey,
  initial,
  anonDefault,
  emptyValue,
  parse,
  merge,
  same,
  sync,
  persistDelayMs = 0,
}) {
  const [value, setValue] = useState(initial);
  const [hydrated, setHydrated] = useState(false);
  // The key `value` was actually loaded from. Writes target this, not
  // `storageKey`, so an in-flight account switch can't persist one user's
  // data into another user's bucket.
  const [scope, setScope] = useState(null);
  const scopeRef = useRef(null);
  const [syncStatus, setSyncStatus] = useState('idle');

  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  // What the cloud is known to hold. A change that leaves `value` equal to
  // this (hydrate, or applying a sync result) doesn't need pushing.
  const lastSyncedRef = useRef(null);
  // Signed-in, no local copy, and the first pull failed.
  const awaitingFirstPullRef = useRef(false);
  // Identifies the active user. Replaced on every account switch so a sync
  // that resolves afterwards can tell it's stale and drop its result.
  const targetRef = useRef({ uid: null, ready: false });

  const runSync = useCallback(async () => {
    const target = targetRef.current;
    if (!target.uid || !target.ready) return;
    setSyncStatus('syncing');
    const res = await sync(target.uid, valueRef.current);
    if (targetRef.current !== target) return;
    if (!res.ok) {
      setSyncStatus('offline');
      return;
    }
    lastSyncedRef.current = res.data;
    awaitingFirstPullRef.current = false;
    // Merge rather than replace: the user may have changed something while
    // the sync was in flight. If so the result differs from `res.data` and
    // the sync effect below pushes again.
    setValue(prev => {
      const next = merge(prev, res.data);
      return same(next, prev) ? prev : next;
    });
    setSyncStatus('synced');
  }, [sync, merge, same]);

  // (Re)load whenever the active user changes.
  useEffect(() => {
    if (initializing) return;
    let active = true;
    const target = { uid, ready: false };
    targetRef.current = target;
    setHydrated(false);

    (async () => {
      let raw = null;
      try {
        raw = await AsyncStorage.getItem(storageKey);
        if (raw == null && legacyKey && uid) {
          // One-time move of the old global blob into the first signed-in
          // user that asks for it, then retire the legacy key. Never into
          // the anon bucket, where the real owner would never see it.
          const legacy = await AsyncStorage.getItem(legacyKey);
          if (legacy != null) {
            await AsyncStorage.setItem(storageKey, legacy);
            await AsyncStorage.removeItem(legacyKey);
            raw = legacy;
          }
        }
      } catch {
        // treat as nothing stored
      }
      let local = null;
      if (raw != null) {
        try {
          local = parse(JSON.parse(raw));
        } catch {
          // corrupt — treat as nothing stored
        }
      }

      let next;
      let status = 'idle';
      if (!uid) {
        next = local ?? anonDefault;
      } else if (local) {
        next = local;
        status = 'syncing';
      } else {
        const res = await sync(uid, emptyValue);
        next = res.ok ? merge(emptyValue, res.data) : emptyValue;
        status = res.ok ? 'synced' : 'offline';
      }
      if (!active) return;

      valueRef.current = next;
      lastSyncedRef.current = next;
      awaitingFirstPullRef.current = !!uid && !local && status === 'offline';
      target.ready = true;
      scopeRef.current = storageKey;
      setValue(next);
      setScope(storageKey);
      setSyncStatus(status);
      setHydrated(true);
      // Had a local copy: show it now, then catch up with other devices.
      if (status === 'syncing') runSync();
    })();

    return () => {
      active = false;
    };
  }, [storageKey, initializing, uid, legacyKey, anonDefault, emptyValue, parse, merge, sync, runSync]);

  // Persist on change (once this scope has loaded).
  useEffect(() => {
    if (!hydrated || !scope) return;
    if (awaitingFirstPullRef.current) {
      // Writing the empty placeholder would stop the next launch from
      // pulling. Once the user changes something it's real data — keep it.
      if (same(value, emptyValue)) return;
      awaitingFirstPullRef.current = false;
    }
    const write = () => AsyncStorage.setItem(scope, JSON.stringify(value)).catch(() => {});
    if (!persistDelayMs) {
      write();
      return;
    }
    const timer = setTimeout(write, persistDelayMs);
    return () => clearTimeout(timer);
  }, [value, hydrated, scope, persistDelayMs, same, emptyValue]);

  // Sync local changes up, debounced. `scope !== storageKey` means an
  // account switch is mid-flight — skip so one user's data never reaches
  // another's doc.
  useEffect(() => {
    if (!hydrated || !uid || scope !== storageKey) return;
    if (lastSyncedRef.current && same(value, lastSyncedRef.current)) return;
    const timer = setTimeout(runSync, SYNC_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, hydrated, uid, scope, storageKey, same, runSync]);

  // Write and sync now, without waiting for the debounce timers.
  const flush = useCallback(async () => {
    const target = targetRef.current;
    if (!target.ready || !scopeRef.current) return;
    const current = valueRef.current;
    if (!(awaitingFirstPullRef.current && same(current, emptyValue))) {
      await AsyncStorage.setItem(scopeRef.current, JSON.stringify(current)).catch(() => {});
    }
    if (target.uid && !(lastSyncedRef.current && same(current, lastSyncedRef.current))) {
      await runSync();
    }
  }, [same, emptyValue, runSync]);

  // Back in the foreground: catch up with other devices. Going to the
  // background: save now, since the OS may kill the app there unannounced.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && uid) runSync();
      else if (state === 'background') flush();
    });
    return () => sub.remove();
  }, [uid, runSync, flush]);

  // Keep retrying while the cloud is unreachable.
  useEffect(() => {
    if (syncStatus !== 'offline') return;
    const timer = setTimeout(runSync, OFFLINE_RETRY_MS);
    return () => clearTimeout(timer);
  }, [syncStatus, runSync]);

  return { value, setValue, hydrated, syncStatus, runSync, flush };
}
