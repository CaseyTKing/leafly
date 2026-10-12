import { buildPlant } from '../static/buildPlant';
import { getWateringStatus } from '../static/watering';

const details = {
  id: 42,
  common_name: 'Peace lily',
  type: 'flower',
  watering: 'Average',
  watering_general_benchmark: { value: '1-2', unit: 'week' },
  sunlight: ['part shade'],
};

describe('H7: a newly added plant', () => {
  it('is not recorded as watered', () => {
    expect(buildPlant(details).lastWateredAt).toBeNull();
  });

  it('is not hidden from "Needs water" for a whole interval', () => {
    expect(getWateringStatus(buildPlant(details)).state).not.toBe('ok');
  });
});

describe('M9: messy Perenual payloads are normalised', () => {
  const UPGRADE = 'Upgrade Plans To Premium/Supreme - https://perenual.com/subscription-api-pricing. I\'m sorry';

  it('turns placeholder strings into empty lists', () => {
    const plant = buildPlant({ ...details, sunlight: UPGRADE, pruning_month: UPGRADE });
    expect(plant.sunlight).toEqual([]);
    expect(plant.pruningMonths).toEqual([]);
  });

  it('drops non-string list entries', () => {
    expect(buildPlant({ ...details, sunlight: ['full sun', 3, null] }).sunlight).toEqual(['full sun']);
  });

  it('never leaves the name undefined', () => {
    expect(buildPlant({ ...details, common_name: undefined }, { common_name: 'Peace lily' }).name).toBe('Peace lily');
    expect(buildPlant({ ...details, common_name: undefined }).name).toBe('Unknown plant');
    expect(buildPlant({ ...details, common_name: UPGRADE }).name).toBe('Unknown plant');
  });

  it('contains no undefined values (Firestore rejects them)', () => {
    const plant = buildPlant({ id: 7 });
    Object.entries(plant).forEach(([k, v]) => expect([k, v]).not.toEqual([k, undefined]));
  });

  it('turns placeholder strings in scalar fields into null', () => {
    const plant = buildPlant({ ...details, cycle: UPGRADE, care_level: UPGRADE, watering: UPGRADE });
    expect(plant.cycle).toBeNull();
    expect(plant.careLevel).toBeNull();
    expect(plant.wateringLabel).toBeNull();
  });

  it('only keeps booleans in yes/no fields', () => {
    const plant = buildPlant({ ...details, indoor: UPGRADE, poisonous_to_pets: 1, edible_fruit: false });
    expect(plant.indoor).toBeNull();
    expect(plant.poisonousToPets).toBe(true);
    expect(plant.edibleFruit).toBe(false);
  });
});

describe('M9: searchPlants', () => {
  const { searchPlants } = require('../static/perenual');
  afterEach(() => {
    delete global.fetch;
  });

  it('returns [] (and does not cache) when the response has no data array', async () => {
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ message: 'quota exceeded' }) }));
    await expect(searchPlants('quota test')).resolves.toEqual([]);
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ data: [{ id: 1, common_name: 'Fern' }] }) }));
    await expect(searchPlants('quota test')).resolves.toEqual([{ id: 1, common_name: 'Fern' }]);
  });
});
