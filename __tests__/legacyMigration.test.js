// L13: the pre-namespacing global blob must go to the first *signed-in*
// user, not get swallowed by a signed-out (anon) launch.
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, waitFor } from '@testing-library/react-native';
import { PlantsProvider, usePlants } from '../static/plantsStore';
import { LEGACY_PLANTS_KEY, plantsKey } from '../static/userScope';

jest.mock('firebase/firestore', () => require('../test-utils/fakeFirestore'));
jest.mock('../static/firebase', () => ({ db: {}, auth: {} }));
const mockAuth = { uid: null, user: null, initializing: false };
jest.mock('../static/authStore', () => ({ useAuth: () => mockAuth }));

const LEGACY = [{ id: 'old-1', name: 'Old fern' }];
const wrapper = ({ children }) => <PlantsProvider>{children}</PlantsProvider>;

beforeEach(async () => {
  require('firebase/firestore').__reset();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(LEGACY_PLANTS_KEY, JSON.stringify(LEGACY));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('leaves the legacy data alone on a signed-out launch', async () => {
  mockAuth.uid = null;
  const { result } = await renderHook(() => usePlants(), { wrapper });
  await waitFor(() => expect(result.current.hydrated).toBe(true));
  expect(result.current.plants.map(p => p.id)).not.toContain('old-1');
  expect(await AsyncStorage.getItem(LEGACY_PLANTS_KEY)).not.toBeNull();
});

it('migrates the legacy data into the first signed-in user', async () => {
  mockAuth.uid = 'u1';
  mockAuth.user = { uid: 'u1' };
  const { result } = await renderHook(() => usePlants(), { wrapper });
  await waitFor(() => expect(result.current.plants.map(p => p.id)).toEqual(['old-1']));
  expect(await AsyncStorage.getItem(LEGACY_PLANTS_KEY)).toBeNull();
  expect(await AsyncStorage.getItem(plantsKey('u1'))).not.toBeNull();
});
