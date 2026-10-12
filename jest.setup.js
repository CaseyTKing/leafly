// Global test doubles. AsyncStorage's native module doesn't exist under Jest,
// so swap in the in-memory mock the package ships for exactly this.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
