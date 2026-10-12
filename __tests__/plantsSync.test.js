// C2 + H2: how the plant store hydrates from, and writes to, the Firestore
// mirror. Runs against an in-memory Firestore (test-utils/fakeFirestore).
import React from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { PlantsProvider, usePlants } from '../static/plantsStore';
import { SEED_PLANTS } from '../static/seedPlants';
import { plantsKey } from '../static/userScope';

jest.mock('firebase/firestore', () => require('../test-utils/fakeFirestore'));
jest.mock('../static/firebase', () => ({ db: {}, auth: {} }));
const mockAuth = { uid: 'u1', user: { uid: 'u1' }, initializing: false };
jest.mock('../static/authStore', () => ({ useAuth: () => mockAuth }));

const fs = require('firebase/firestore');

const plant = (id, extra = {}) => ({ id, name: id, wateringIntervalDays: 7, lastWateredAt: null, ...extra });
const cloudPlantIds = () => (fs.__store.get('users/u1')?.plants ?? []).map(p => p.id).sort();
const wrapper = ({ children }) => <PlantsProvider>{children}</PlantsProvider>;

async function mount() {
  const hook = await renderHook(() => usePlants(), { wrapper });
  await waitFor(() => expect(hook.result.current.hydrated).toBe(true));
  return hook;
}

let appStateListener;
beforeEach(async () => {
  fs.__reset();
  await AsyncStorage.clear();
  appStateListener = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
    appStateListener = fn;
    return { remove: () => {} };
  });
  // Silence the expected "pull failed" warnings.
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('C2: first pull on a new device', () => {
  it('does not show the demo seed plants when the cloud pull fails', async () => {
    fs.__store.set('users/u1', { plants: [plant('real-1'), plant('real-2')] });
    fs.__setOffline(true);

    const { result } = await mount();

    expect(result.current.plants).not.toEqual(SEED_PLANTS);
    expect(result.current.plants.map(p => p.id)).not.toContain('stub-1');
  });

  it('does not overwrite the cloud collection after a failed pull', async () => {
    fs.__store.set('users/u1', { plants: [plant('real-1'), plant('real-2')] });
    fs.__setOffline(true);
    const { result } = await mount();

    // Connection comes back and the user does something.
    fs.__setOffline(false);
    await act(async () => result.current.addPlant(plant('new-1')));

    await waitFor(() => expect(cloudPlantIds()).toEqual(['new-1', 'real-1', 'real-2']), {
      timeout: 4000,
    });
    expect(cloudPlantIds()).not.toContain('stub-1');
  });

  it('treats a missing user doc (sign-up race) as an empty collection, not the seeds', async () => {
    const { result } = await mount();
    expect(result.current.plants).toEqual([]);
  });

  it('retries the pull when the app returns to the foreground', async () => {
    fs.__store.set('users/u1', { plants: [plant('real-1')] });
    fs.__setOffline(true);
    const { result } = await mount();
    expect(result.current.plants).toEqual([]);

    fs.__setOffline(false);
    await act(async () => appStateListener?.('active'));
    await waitFor(() => expect(result.current.plants.map(p => p.id)).toEqual(['real-1']));
  });

  it('still seeds the signed-out (anon) bucket', async () => {
    mockAuth.uid = null;
    mockAuth.user = null;
    try {
      const { result } = await mount();
      expect(result.current.plants).toEqual(SEED_PLANTS);
    } finally {
      mockAuth.uid = 'u1';
      mockAuth.user = { uid: 'u1' };
    }
  });
});

describe('H2: two devices sharing one account', () => {
  it('picks up a plant another device added, on launch', async () => {
    // This device last saw [shared]; the other device has since added "fromB".
    await AsyncStorage.setItem(plantsKey('u1'), JSON.stringify([plant('shared')]));
    fs.__store.set('users/u1', { plants: [plant('shared'), plant('fromB', { updatedAt: Date.now() })] });

    const { result } = await mount();
    await waitFor(() =>
      expect(result.current.plants.map(p => p.id).sort()).toEqual(['fromB', 'shared'])
    );
  });

  it('does not delete the other device\'s plant when this device pushes', async () => {
    await AsyncStorage.setItem(plantsKey('u1'), JSON.stringify([plant('shared')]));
    const { result } = await mount();

    // Other device adds a plant after this one launched.
    fs.__store.set('users/u1', { plants: [plant('shared'), plant('fromB', { updatedAt: Date.now() })] });
    await act(async () => result.current.waterPlant('shared'));

    await waitFor(
      () => {
        const cloud = fs.__store.get('users/u1').plants;
        expect(cloud.find(p => p.id === 'shared').lastWateredAt).not.toBeNull();
      },
      { timeout: 4000 }
    );
    expect(cloudPlantIds()).toEqual(['fromB', 'shared']);
  });

  it('pulls changes made elsewhere when the app returns to the foreground', async () => {
    fs.__store.set('users/u1', { plants: [plant('shared')] });
    const { result } = await mount();
    await waitFor(() => expect(result.current.plants.map(p => p.id)).toEqual(['shared']));

    fs.__store.set('users/u1', {
      ...fs.__store.get('users/u1'),
      plants: [plant('shared'), plant('fromB', { updatedAt: Date.now() + 1000 })],
    });
    await act(async () => appStateListener?.('active'));
    await waitFor(() =>
      expect(result.current.plants.map(p => p.id).sort()).toEqual(['fromB', 'shared'])
    );
  });

  it('propagates a deletion instead of resurrecting the plant', async () => {
    fs.__store.set('users/u1', { plants: [plant('keep'), plant('gone')] });
    const { result } = await mount();
    await waitFor(() => expect(result.current.plants).toHaveLength(2));

    await act(async () => result.current.removePlant('gone'));
    await waitFor(() => expect(cloudPlantIds()).toEqual(['keep']), { timeout: 4000 });
  });
});

describe('account switch on one device', () => {
  it("never shows or writes one user's plants into another user's account", async () => {
    fs.__store.set('users/u1', { plants: [plant('u1-plant')] });
    fs.__store.set('users/u2', { plants: [plant('u2-plant')] });
    const hook = await mount();
    await waitFor(() => expect(hook.result.current.plants.map(p => p.id)).toEqual(['u1-plant']));

    mockAuth.uid = 'u2';
    mockAuth.user = { uid: 'u2' };
    try {
      await hook.rerender();
      await waitFor(() => expect(hook.result.current.plants.map(p => p.id)).toEqual(['u2-plant']));
      await act(async () => hook.result.current.waterPlant('u2-plant'));
      await waitFor(
        () => expect(fs.__store.get('users/u2').plants[0].lastWateredAt).not.toBeNull(),
        { timeout: 4000 }
      );
      expect(fs.__store.get('users/u2').plants.map(p => p.id)).toEqual(['u2-plant']);
      expect(fs.__store.get('users/u1').plants.map(p => p.id)).toEqual(['u1-plant']);
    } finally {
      mockAuth.uid = 'u1';
      mockAuth.user = { uid: 'u1' };
    }
  });
});
