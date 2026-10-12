// L10: changes made just before sign-out or before the app is backgrounded
// (and possibly killed) must not be lost to the debounce timers.
import React from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { SettingsProvider, useSettings } from '../static/settingsStore';
import { PlantsProvider, usePlants } from '../static/plantsStore';
import { settingsKey } from '../static/userScope';

jest.mock('firebase/firestore', () => require('../test-utils/fakeFirestore'));
jest.mock('../static/firebase', () => ({ db: {}, auth: {} }));
jest.mock('../static/authStore', () => ({
  useAuth: () => ({ uid: 'u1', user: { uid: 'u1' }, initializing: false }),
}));

const fs = require('firebase/firestore');
let listeners;

beforeEach(async () => {
  fs.__reset();
  await AsyncStorage.clear();
  listeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, fn) => {
    listeners.push(fn);
    return { remove: () => {} };
  });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const background = () => act(async () => listeners.forEach(fn => fn('background')));

it('saves a settings change immediately when the app goes to the background', async () => {
  const { result } = await renderHook(() => useSettings(), {
    wrapper: ({ children }) => <SettingsProvider>{children}</SettingsProvider>,
  });
  await waitFor(() => expect(result.current.hydrated).toBe(true));

  await act(async () => result.current.setSetting('theme')('dark'));
  await background();
  // Well inside the 400 ms persist debounce and 1.5 s sync debounce.
  const saved = JSON.parse(await AsyncStorage.getItem(settingsKey('u1')));
  expect(saved.theme).toBe('dark');
  await waitFor(() => expect(fs.__store.get('users/u1')?.settings?.theme).toBe('dark'), { timeout: 500 });
});

it('pushes the last plant change before signing out (flush)', async () => {
  const { result } = await renderHook(() => usePlants(), {
    wrapper: ({ children }) => <PlantsProvider>{children}</PlantsProvider>,
  });
  await waitFor(() => expect(result.current.hydrated).toBe(true));

  await act(async () => result.current.addPlant({ id: 'last-minute', name: 'Fern' }));
  await act(async () => result.current.flush());
  expect(fs.__store.get('users/u1').plants.map(p => p.id)).toEqual(['last-minute']);
});
