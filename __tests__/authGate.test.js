// M2: losing the auth session (revoked token, account deleted elsewhere)
// must take the user back to Welcome instead of leaving them inside the tabs
// on the shared anon data.
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { RootNavigator } from '../App';

const mockAuthState = { user: null, uid: null, initializing: false, devGuest: false, signedIn: false };
jest.mock('../static/authStore', () => ({
  useAuth: () => mockAuthState,
  AuthProvider: ({ children }) => children,
}));
jest.mock('../static/settingsStore', () => {
  const colors = new Proxy({}, { get: () => '#000' });
  return {
    useSettings: () => ({ theme: 'light', colors }),
    useThemeColors: () => colors,
    SettingsProvider: ({ children }) => children,
  };
});
jest.mock('../static/plantsStore', () => ({ PlantsProvider: ({ children }) => children }));
jest.mock('../static/tutorial', () => ({ TutorialOverlay: () => null }));
jest.mock('../static/useReminders', () => ({ useReminders: () => {} }));
jest.mock('../static/useReminderTaps', () => ({ useReminderTaps: () => {} }));
function mockScreen(name) {
  const MockScreen = () => {
    const { Text: T } = require('react-native');
    return <T>{`screen:${name}`}</T>;
  };
  MockScreen.displayName = `Mock${name}`;
  return MockScreen;
}
jest.mock('../screens/welcome', () => mockScreen('Welcome'));
jest.mock('../screens/logIn', () => mockScreen('Login'));
jest.mock('../screens/signUp', () => mockScreen('Signup'));
jest.mock('../screens/dashboard', () => mockScreen('Dashboard'));
jest.mock('../screens/weather', () => mockScreen('Weather'));
jest.mock('../screens/settings', () => mockScreen('Settings'));
jest.mock('../screens/water', () => mockScreen('Water'));
jest.mock('../screens/plants', () => mockScreen('Plants'));
jest.mock('../screens/shop', () => mockScreen('Shop'));
jest.mock('../screens/details', () => mockScreen('Details'));

const signIn = () => Object.assign(mockAuthState, { user: { uid: 'u1' }, uid: 'u1', signedIn: true });
const signOutState = () => Object.assign(mockAuthState, { user: null, uid: null, signedIn: false });

afterEach(signOutState);

it('shows Welcome when signed out and the tabs when signed in', async () => {
  const view = await render(<RootNavigator />);
  expect(screen.getByText('screen:Welcome')).toBeTruthy();

  signIn();
  await view.rerender(<RootNavigator />);
  await waitFor(() => expect(screen.getByText('screen:Dashboard')).toBeTruthy());
});

it('returns to Welcome when the session ends while inside the app', async () => {
  signIn();
  const view = await render(<RootNavigator />);
  await waitFor(() => expect(screen.getByText('screen:Dashboard')).toBeTruthy());

  signOutState();
  await view.rerender(<RootNavigator />);
  await waitFor(() => expect(screen.getByText('screen:Welcome')).toBeTruthy());
  expect(screen.queryByText('screen:Dashboard')).toBeNull();
});
