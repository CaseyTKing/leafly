// C2 (settings half): a failed first pull must not replace the user's cloud
// settings with defaults. H2: changes from another device arrive.
import React from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { SettingsProvider, useSettings } from '../static/settingsStore';
import { settingsKey } from '../static/userScope';

jest.mock('firebase/firestore', () => require('../test-utils/fakeFirestore'));
jest.mock('../static/firebase', () => ({ db: {}, auth: {} }));
jest.mock('../static/authStore', () => ({
  useAuth: () => ({ uid: 'u1', user: { uid: 'u1' }, initializing: false }),
}));

const fs = require('firebase/firestore');
const wrapper = ({ children }) => <SettingsProvider>{children}</SettingsProvider>;

async function mount() {
  const hook = await renderHook(() => useSettings(), { wrapper });
  await waitFor(() => expect(hook.result.current.hydrated).toBe(true));
  return hook;
}

let appStateListener;
beforeEach(async () => {
  fs.__reset();
  await AsyncStorage.clear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, fn) => {
    appStateListener = fn;
    return { remove: () => {} };
  });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('does not overwrite cloud settings with defaults after a failed first pull', async () => {
  fs.__store.set('users/u1', { settings: { theme: 'dark', tempUnit: 'F' } });
  fs.__setOffline(true);
  const { result } = await mount();

  // Defaults are shown, but not saved as if they were the user's choice.
  await new Promise(r => setTimeout(r, 600));
  expect(await AsyncStorage.getItem(settingsKey('u1'))).toBeNull();

  // Back online: the user's real settings arrive.
  fs.__setOffline(false);
  await act(async () => appStateListener?.('active'));
  await waitFor(() => expect(result.current.settings.theme).toBe('dark'));
  expect(fs.__store.get('users/u1').settings.tempUnit).toBe('F');
});

it('picks up a newer change made on another device', async () => {
  await AsyncStorage.setItem(settingsKey('u1'), JSON.stringify({ theme: 'light', updatedAt: 1 }));
  fs.__store.set('users/u1', { settings: { theme: 'dark', updatedAt: 2 } });
  const { result } = await mount();
  await waitFor(() => expect(result.current.settings.theme).toBe('dark'));
});

it('pushes a local change that is newer than the cloud copy', async () => {
  fs.__store.set('users/u1', { settings: { theme: 'light', updatedAt: 1 } });
  const { result } = await mount();
  await act(async () => result.current.setSetting('theme')('dark'));
  await waitFor(() => expect(fs.__store.get('users/u1').settings.theme).toBe('dark'), { timeout: 4000 });
});
