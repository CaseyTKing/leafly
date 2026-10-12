// H3: account deletion re-authenticates first, so a failure leaves the
// user's cloud data untouched; and a queued sync can't re-create the doc.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reauthenticateWithCredential, deleteUser } from 'firebase/auth';
import { deleteAccount } from '../static/deleteAccount';
import { syncPlants } from '../static/cloudMirror';
import { plantsKey } from '../static/userScope';

jest.mock('firebase/firestore', () => require('../test-utils/fakeFirestore'));
jest.mock('../static/firebase', () => ({ db: {}, auth: {} }));
jest.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: (email, password) => ({ email, password }) },
  reauthenticateWithCredential: jest.fn(),
  deleteUser: jest.fn(),
}));

const fs = require('firebase/firestore');
const user = { uid: 'u1', email: 'a@b.c' };

beforeEach(async () => {
  fs.__reset();
  fs.__store.set('users/u1', { plants: [{ id: 'p1' }] });
  await AsyncStorage.clear();
  await AsyncStorage.setItem(plantsKey('u1'), '[]');
  reauthenticateWithCredential.mockReset().mockResolvedValue({});
  deleteUser.mockReset().mockResolvedValue();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('deletes nothing when re-authentication fails', async () => {
  reauthenticateWithCredential.mockRejectedValue({ code: 'auth/wrong-password' });
  const res = await deleteAccount(user, 'bad');
  expect(res).toEqual({ ok: false, step: 'reauth', code: 'auth/wrong-password' });
  expect(fs.__store.has('users/u1')).toBe(true);
  expect(deleteUser).not.toHaveBeenCalled();
});

it('deletes cloud data, the account and the local cache on success', async () => {
  const res = await deleteAccount(user, 'good');
  expect(res).toEqual({ ok: true });
  expect(fs.__store.has('users/u1')).toBe(false);
  expect(deleteUser).toHaveBeenCalledWith(user);
  expect(await AsyncStorage.getItem(plantsKey('u1'))).toBeNull();
});

it('stops a queued sync from re-creating the deleted doc', async () => {
  await deleteAccount(user, 'good');
  const res = await syncPlants('u1', { plants: [{ id: 'p1' }], deleted: {} });
  expect(res.ok).toBe(false);
  expect(fs.__store.has('users/u1')).toBe(false);
});
