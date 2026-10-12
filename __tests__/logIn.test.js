// M12: "Forgot password?" sends a reset email without revealing whether the
// account exists.
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { sendPasswordResetEmail } from 'firebase/auth';
import LoginScreen from '../screens/logIn';

jest.mock('../static/firebase', () => ({ auth: {} }));
jest.mock('../static/aeroBackdrop', () => ({ AeroBackdrop: () => null }));
jest.mock('../static/settingsStore', () => ({ useStyles: () => ({}) }));
jest.mock('../static/authStore', () => ({ useAuth: () => ({ enterAsDevGuest: jest.fn() }) }));
jest.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
}));

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  sendPasswordResetEmail.mockReset();
});
afterEach(() => jest.restoreAllMocks());

async function forgot(email) {
  await render(<LoginScreen />);
  if (email) await fireEvent.changeText(screen.getByPlaceholderText('example@Leafly.com'), email);
  await fireEvent.press(screen.getByText('Forgot password?'));
}

it('asks for the email first', async () => {
  await forgot('');
  expect(sendPasswordResetEmail).not.toHaveBeenCalled();
});

it('sends a reset email', async () => {
  sendPasswordResetEmail.mockResolvedValue();
  await forgot('a@b.co');
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Check your email', expect.stringContaining('a@b.co')));
  expect(sendPasswordResetEmail).toHaveBeenCalledWith({}, 'a@b.co');
});

it('gives the same answer when no account exists', async () => {
  sendPasswordResetEmail.mockRejectedValue({ code: 'auth/user-not-found' });
  await forgot('nobody@b.co');
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Check your email', expect.any(String)));
});
