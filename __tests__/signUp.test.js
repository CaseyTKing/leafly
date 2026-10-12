// M1: once the auth user exists, a failing profile/doc write must not strand
// the user on the sign-up screen. (Since M2 the navigator itself moves to the
// app when auth state changes, so "entered the app" = the success path ran.)
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { setDoc } from 'firebase/firestore';
import SignupScreen from '../screens/signUp';

const mockStartTutorial = jest.fn();
jest.mock('../static/authStore', () => ({ useAuth: () => ({ enterAsDevGuest: jest.fn() }) }));
jest.mock('../static/firebase', () => ({ auth: {}, db: {} }));
jest.mock('../static/aeroBackdrop', () => ({ AeroBackdrop: () => null }));
jest.mock('../static/settingsStore', () => ({
  useStyles: () => ({}),
  useTutorial: () => ({ startTutorial: mockStartTutorial }),
}));
jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(),
  sendEmailVerification: jest.fn(async () => {}),
}));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(() => ({})), setDoc: jest.fn() }));

beforeEach(() => {
  mockStartTutorial.mockClear();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  createUserWithEmailAndPassword.mockResolvedValue({ user: { uid: 'u1' } });
  updateProfile.mockResolvedValue();
  setDoc.mockResolvedValue();
});
afterEach(() => jest.restoreAllMocks());

async function submit() {
  await render(<SignupScreen />);
  await fireEvent.changeText(screen.getByPlaceholderText('example@Leafly.com'), 'a@b.co');
  await fireEvent.changeText(screen.getByPlaceholderText('Password'), 'secret1');
  await fireEvent.press(screen.getByText('Sign Up!'));
}

it('enters the app even if writing the user doc fails', async () => {
  setDoc.mockRejectedValue(Object.assign(new Error('offline'), { code: 'unavailable' }));
  updateProfile.mockRejectedValue(new Error('offline'));
  await submit();
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Success', 'Account created!'));
  expect(mockStartTutorial).toHaveBeenCalled();
  expect(Alert.alert).not.toHaveBeenCalledWith('Sign Up Error', expect.anything());
});

it('still reports a failure to create the account', async () => {
  createUserWithEmailAndPassword.mockRejectedValue({ code: 'auth/email-already-in-use' });
  await submit();
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Sign Up Error', 'That email is already registered'));
  expect(mockStartTutorial).not.toHaveBeenCalled();
});
