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
