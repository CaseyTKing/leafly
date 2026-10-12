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
