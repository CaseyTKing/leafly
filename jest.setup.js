// Global test doubles. AsyncStorage's native module doesn't exist under Jest,
// so swap in the in-memory mock the package ships for exactly this.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// lucide-react-native ships untranspiled ESM; icons are irrelevant to tests,
// so every icon renders nothing.
jest.mock('lucide-react-native', () =>
  new Proxy({}, { get: (_t, name) => (name === '__esModule' ? false : () => null) })
);

// Native gesture-handler module (used by the stack navigator).
require('react-native-gesture-handler/jestSetup');

// Firebase is never initialised in tests. Files that need specific
// behaviour re-mock these; `httpsCallable` is set per test (see
// test-utils/mockCallables.js).
jest.mock('./static/firebase', () => ({ auth: {}, db: {}, functions: {} }));
jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: jest.fn(() => async () => {
    throw Object.assign(new Error('No callable mocked'), { code: 'functions/internal' });
  }),
}));

// expo-notifications has no native module under Jest. Tests that check
// scheduling inspect these mocks.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => {}),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  clearLastNotificationResponseAsync: jest.fn(async () => {}),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: () => {} })),
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
