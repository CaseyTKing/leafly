import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { SEED_PLANTS } from './seedPlants';
import { useAuth } from './authStore';
import { syncPlants } from './cloudMirror';
import { EMPTY_PLANTS_STATE, toPlantsState, mergePlantStates, samePlantsState } from './sync';
import { useSyncedState } from './useSyncedState';
import { plantsKey as keyFor, LEGACY_PLANTS_KEY as LEGACY_KEY } from './userScope';

// Shared plant list so the Dashboard, Plants screen and Details screen
// all read/write the same data. Persisted to AsyncStorage, namespaced by
// the signed-in user's uid so switching accounts on one device doesn't
// inherit the previous user's collection. The `anon` bucket backs the
// signed-out / "Developer: Skip" path, and is the only one that gets the
// demo seed plants.
//
// Synced with `users/{uid}.plants` in Firestore per plant (see sync.js and
// useSyncedState.js): every change stamps the plant with `updatedAt`, and
// removals leave a tombstone in `deleted`, so two devices editing the same
// collection merge instead of overwriting each other.

const ANON_DEFAULT = { plants: SEED_PLANTS, deleted: {} };

const PlantsContext = createContext(null);

export function PlantsProvider({ children }) {
  const { uid, initializing } = useAuth();
  const storageKey = useMemo(() => keyFor(uid), [uid]);

  const { value: data, setValue: setData, hydrated, syncStatus, flush } = useSyncedState({
    uid,
    initializing,
    storageKey,
    legacyKey: LEGACY_KEY,
    initial: EMPTY_PLANTS_STATE,
    anonDefault: ANON_DEFAULT,
    emptyValue: EMPTY_PLANTS_STATE,
    parse: toPlantsState,
    merge: mergePlantStates,
    same: samePlantsState,
    sync: syncPlants,
  });
  const plants = data.plants;

  // Apply `change` to one plant and stamp it so the sync merge knows it's
  // the newest version.
  const updatePlant = useCallback(
    (id, change) =>
      setData(prev => ({
        ...prev,
        plants: prev.plants.map(p =>
          p.id === id ? { ...p, ...change(p), updatedAt: Date.now() } : p
        ),
      })),
    [setData]
  );

  const addPlant = useCallback(
    plant =>
      setData(prev => ({ ...prev, plants: [...prev.plants, { ...plant, updatedAt: Date.now() }] })),
    [setData]
  );

  const removePlant = useCallback(
    id =>
      setData(prev => ({
        plants: prev.plants.filter(p => p.id !== id),
        deleted: { ...prev.deleted, [id]: Date.now() },
      })),
    [setData]
  );

  const waterPlant = useCallback(
    id => updatePlant(id, () => ({ lastWateredAt: new Date().toISOString() })),
    [updatePlant]
  );

  // Assign a plant to a location/room. Pass '' or null to clear it
  // (the plant then falls into the "Unsorted" group on the My Plants screen).
  const setPlantLocation = useCallback(
    (id, location) =>
      updatePlant(id, () => {
        const loc = typeof location === 'string' ? location.trim() : '';
        return { location: loc || null };
      }),
    [updatePlant]
  );

  const value = useMemo(
    () => ({ plants, hydrated, syncStatus, flush, addPlant, removePlant, waterPlant, setPlantLocation }),
    [plants, hydrated, syncStatus, flush, addPlant, removePlant, waterPlant, setPlantLocation]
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
