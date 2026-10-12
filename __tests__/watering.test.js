import { parseWateringDays } from '../static/perenual';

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
