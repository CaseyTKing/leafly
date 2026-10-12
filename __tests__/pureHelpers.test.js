import { groupPlantsByLocation, getLocations, UNSORTED } from '../static/plantGroups';
import { batteryLevel, moistureLevel, formatMoisture } from '../static/sensors';

describe('groupPlantsByLocation', () => {
  it('orders named rooms A→Z and puts Unsorted last', () => {
    const plants = [
      { id: 'a', location: 'Kitchen' },
      { id: 'b', location: null },
      { id: 'c', location: '  Bedroom ' },
      { id: 'd', location: 'Kitchen' },
    ];
    const groups = groupPlantsByLocation(plants);
    expect(groups.map(g => g.key)).toEqual(['Bedroom', 'Kitchen', UNSORTED]);
    expect(groups[1].plants.map(p => p.id)).toEqual(['a', 'd']);
  });

  it('omits the Unsorted bucket when every plant has a room', () => {
    expect(groupPlantsByLocation([{ id: 'a', location: 'Hall' }]).map(g => g.key)).toEqual(['Hall']);
  });

  it('lists distinct rooms', () => {
    expect(getLocations([{ location: 'b' }, { location: 'a' }, { location: 'b' }, {}])).toEqual(['a', 'b']);
  });
});

describe('sensor bands', () => {
  it('classifies battery levels at the boundaries', () => {
    expect(batteryLevel(15)).toBe('critical');
    expect(batteryLevel(16)).toBe('low');
    expect(batteryLevel(35)).toBe('low');
    expect(batteryLevel(36)).toBe('ok');
  });

  it('classifies moisture levels at the boundaries', () => {
    expect(moistureLevel(30)).toBe('dry');
    expect(moistureLevel(70)).toBe('moist');
    expect(moistureLevel(71)).toBe('wet');
    expect(formatMoisture(50, 'band')).toBe('Moist');
    expect(formatMoisture(50, 'percent')).toBe('50%');
  });
});

describe('L4: filterByIndoor', () => {
  const { filterByIndoor } = require('../static/plantGroups');
  const plants = [
    { id: 'in', indoor: true },
    { id: 'out', indoor: false },
    { id: 'unknown', indoor: null },
  ];
  const ids = f => filterByIndoor(plants, f).map(p => p.id);

  it('Outdoor shows only plants known to be outdoor', () => {
    expect(ids('outdoor')).toEqual(['out']);
  });
  it('Indoor shows only plants known to be indoor', () => {
    expect(ids('indoor')).toEqual(['in']);
  });
  it('All shows everything', () => {
    expect(ids('all')).toEqual(['in', 'out', 'unknown']);
  });
});
