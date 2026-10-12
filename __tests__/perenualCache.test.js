// M10: species details survive an app restart (no second request against
// the user's daily limit / the shared Perenual quota).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { mockCallables } from '../test-utils/mockCallables';

const DETAILS = { id: 9, common_name: 'Pothos' };

function freshModule() {
  let mod;
  jest.isolateModules(() => {
    mod = require('../static/perenual');
  });
  return mod;
}

it('reuses species details fetched in an earlier session', async () => {
  await AsyncStorage.clear();
  const calls = mockCallables({ plantDetails: () => ({ details: DETAILS }) });
  await expect(freshModule().getPlantDetails(9)).resolves.toEqual(DETAILS);
  // Simulate an app restart: new module instance, empty in-memory cache.
  await expect(freshModule().getPlantDetails(9)).resolves.toEqual(DETAILS);
  expect(calls).toHaveLength(1);
});
