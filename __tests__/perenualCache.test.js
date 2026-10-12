// M10: species details survive an app restart (no second request against
// the shared daily quota).
import AsyncStorage from '@react-native-async-storage/async-storage';

const DETAILS = { id: 9, common_name: 'Pothos' };

beforeEach(async () => {
  await AsyncStorage.clear();
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => DETAILS }));
});
afterEach(() => {
  delete global.fetch;
});

function freshModule() {
  let mod;
  jest.isolateModules(() => {
    mod = require('../static/perenual');
  });
  return mod;
}

it('reuses species details fetched in an earlier session', async () => {
  await expect(freshModule().getPlantDetails(9)).resolves.toEqual(DETAILS);
  // Simulate an app restart: new module instance, empty in-memory cache.
  await expect(freshModule().getPlantDetails(9)).resolves.toEqual(DETAILS);
  expect(fetch).toHaveBeenCalledTimes(1);
});
