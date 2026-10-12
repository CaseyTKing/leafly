import { parseWateringDays } from '../static/perenual';
import { getWateringStatus, sortByThirst, splitForDashboard } from '../static/watering';

describe('H4: parseWateringDays respects the benchmark unit', () => {
  it('converts a weekly range to days', () => {
    // "1-2 weeks" → average 1.5 weeks ≈ 10.5 → 11 days, not 2.
    expect(parseWateringDays({ value: '1-2', unit: 'week' })).toBe(11);
  });

  it('handles plural, capitalised and padded units', () => {
    expect(parseWateringDays({ value: '2', unit: ' Weeks ' })).toBe(14);
    expect(parseWateringDays({ value: '1', unit: 'month' })).toBe(30);
  });

  it('keeps day benchmarks as they are', () => {
    expect(parseWateringDays({ value: '"7-10"', unit: 'days' })).toBe(9);
    expect(parseWateringDays({ value: '5', unit: 'day' })).toBe(5);
  });

  it('treats a missing unit as days', () => {
    expect(parseWateringDays({ value: '3' })).toBe(3);
  });

  it('reads decimals', () => {
    expect(parseWateringDays({ value: '0.5', unit: 'week' })).toBe(4);
  });

  it('returns null when there is nothing to parse', () => {
    expect(parseWateringDays(null)).toBeNull();
    expect(parseWateringDays({ value: '' })).toBeNull();
    expect(parseWateringDays({ value: 'Upgrade Plans To Premium' })).toBeNull();
  });

  it('returns null for an unknown unit rather than guessing', () => {
    expect(parseWateringDays({ value: '2', unit: 'fortnights' })).toBeNull();
  });
});

const NOW = new Date('2026-10-12T12:00:00Z');
const daysAgo = n => new Date(NOW.getTime() - n * 86400000).toISOString();

describe('M3: plants without a watering interval', () => {
  it('are not in "Needs water" once watered', () => {
    const s = getWateringStatus({ wateringIntervalDays: null, lastWateredAt: daysAgo(0) }, NOW);
    expect(s.needsWater).toBe(false);
  });

  it('are not in "Needs water" before they have been watered either', () => {
    const s = getWateringStatus({ wateringIntervalDays: null, lastWateredAt: null }, NOW);
    expect(s.needsWater).toBe(false);
    expect(s.state).toBe('noSchedule');
  });

  it('get their own dashboard group instead of "Needs water" or "Coming up"', () => {
    const plants = [
      { id: 'thirsty', wateringIntervalDays: 3, lastWateredAt: daysAgo(5) },
      { id: 'fine', wateringIntervalDays: 7, lastWateredAt: daysAgo(1) },
      { id: 'noSchedule', wateringIntervalDays: null, lastWateredAt: daysAgo(1) },
    ];
    const { thirsty, upcoming, noSchedule } = splitForDashboard(sortByThirst(plants, NOW));
    expect(thirsty.map(e => e.plant.id)).toEqual(['thirsty']);
    expect(upcoming.map(e => e.plant.id)).toEqual(['fine']);
    expect(noSchedule.map(e => e.plant.id)).toEqual(['noSchedule']);
  });
});

describe('getWateringStatus', () => {
  it('asks for a first watering when the interval is known but it was never watered (H7)', () => {
    const s = getWateringStatus({ wateringIntervalDays: 7, lastWateredAt: null }, NOW);
    expect(s.needsWater).toBe(true);
    expect(s.state).toBe('unwatered');
  });

  it('leaves the "Water" button working: watering moves it out of Needs water', () => {
    const s = getWateringStatus({ wateringIntervalDays: 7, lastWateredAt: NOW.toISOString() }, NOW);
    expect(s.needsWater).toBe(false);
  });

  it('reports overdue / today / soon / ok', () => {
    const at = (interval, ago) => getWateringStatus({ wateringIntervalDays: interval, lastWateredAt: daysAgo(ago) }, NOW).state;
    expect(at(3, 5)).toBe('overdue');
    expect(at(3, 3)).toBe('today');
    expect(at(3, 1)).toBe('soon');
    expect(at(10, 1)).toBe('ok');
  });
});
