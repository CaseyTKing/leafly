import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SEED_PLANTS } from './seedPlants';
import { useAuth } from './authStore';
import { pullUserData, pushUserField } from './cloudMirror';
import { plantsKey as keyFor, LEGACY_PLANTS_KEY as LEGACY_KEY } from './userScope';

// Shared plant list so the Dashboard, Plants screen and Details screen
// all read/write the same data. Persisted to AsyncStorage, namespaced by
// the signed-in user's uid so switching accounts on one device doesn't
// inherit the previous user's collection. The `anon` bucket backs the
// signed-out / "Developer: Skip" path.
//
// AsyncStorage is the source of truth; `users/{uid}.plants` in Firestore is
// a best-effort mirror — pulled once when a device has no local copy yet
// (first sign-in on a new install), pushed on every change after that.

const MIRROR_DEBOUNCE_MS = 1500;

const PlantsContext = createContext(null);

export function PlantsProvider({ children }) {
  const { uid, initializing } = useAuth();
  const storageKey = useMemo(() => keyFor(uid), [uid]);

  const [plants, setPlants] = useState(SEED_PLANTS);
  const [hydrated, setHydrated] = useState(false);
  // The key `plants` was actually loaded from. Writes target this, not
  // `storageKey`, so an in-flight account switch can't persist one user's
  // list into another user's bucket.
  const [scope, setScope] = useState(null);
  // The `setPlants` inside hydrate trips the mirror effect too — skip that
  // one push so launching the app doesn't clobber the cloud copy (which may
  // hold a newer change from another device) with what we just read.
  const skipNextMirror = useRef(false);

  // (Re)load whenever the active user changes.
  useEffect(() => {
    if (initializing) return;
    let active = true;
    setHydrated(false);

    (async () => {
      let raw = null;
      try {
        raw = await AsyncStorage.getItem(storageKey);
        if (raw == null) {
          // One-time move of the old global blob into the first scope that
          // asks for it, then retire the legacy key.
          const legacy = await AsyncStorage.getItem(LEGACY_KEY);
          if (legacy != null) {
            await AsyncStorage.setItem(storageKey, legacy);
            await AsyncStorage.removeItem(LEGACY_KEY);
            raw = legacy;
          }
        }
      } catch {
        // fall through to the seed list
      }
      // Nothing local for this user on this device — try the cloud mirror
      // before falling back to the seed list. Not for the anon/dev bucket.
      let cloudPlants = null;
      if (raw == null && uid) {
        const data = await pullUserData(uid);
        if (data && Array.isArray(data.plants)) cloudPlants = data.plants;
      }

      if (!active) return;
      let next = SEED_PLANTS;
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) next = parsed;
        } catch {
          // keep the seed list
        }
      } else if (cloudPlants) {
        next = cloudPlants; // may legitimately be [] for a new account
      }
      skipNextMirror.current = true;
      setPlants(next);
      setScope(storageKey);
      setHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, [storageKey, initializing, uid]);

  // Persist on change (once this scope has loaded).
  useEffect(() => {
    if (!hydrated || !scope) return;
    AsyncStorage.setItem(scope, JSON.stringify(plants)).catch(() => {});
  }, [plants, hydrated, scope]);

  // Mirror up to Firestore, debounced. `scope !== storageKey` means an
  // account switch is mid-flight — skip so we never write one user's list
  // into another's doc.
  useEffect(() => {
    if (!hydrated || !uid || scope !== storageKey) return;
    if (skipNextMirror.current) {
      skipNextMirror.current = false;
      return;
    }
    const timer = setTimeout(() => {
      pushUserField(uid, 'plants', plants);
    }, MIRROR_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [plants, hydrated, uid, scope, storageKey]);

  const addPlant = useCallback(plant => setPlants(prev => [...prev, plant]), []);

  const removePlant = useCallback(
    id => setPlants(prev => prev.filter(p => p.id !== id)),
    []
  );

  const waterPlant = useCallback(
    id =>
      setPlants(prev =>
        prev.map(p =>
          p.id === id ? { ...p, lastWateredAt: new Date().toISOString() } : p
        )
      ),
    []
  );

  // Assign a plant to a location/room. Pass '' or null to clear it
  // (the plant then falls into the "Unsorted" group on the My Plants screen).
  const setPlantLocation = useCallback(
    (id, location) =>
      setPlants(prev =>
        prev.map(p => {
          if (p.id !== id) return p;
          const loc = typeof location === 'string' ? location.trim() : '';
          return { ...p, location: loc || null };
        })
      ),
    []
  );

  const value = useMemo(
    () => ({ plants, hydrated, addPlant, removePlant, waterPlant, setPlantLocation }),
    [plants, hydrated, addPlant, removePlant, waterPlant, setPlantLocation]
  );

  return <PlantsContext.Provider value={value}>{children}</PlantsContext.Provider>;
}

export function usePlants() {
  const ctx = useContext(PlantsContext);
  if (!ctx) {
    throw new Error('usePlants must be used inside a <PlantsProvider>');
  }
  return ctx;
}
