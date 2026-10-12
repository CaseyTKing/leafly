// H5: which watering reminders to schedule, and when.
import { planReminders, MAX_REMINDERS } from '../static/reminders';

// Local-time helpers (reminders follow the phone's clock).
const at = (d, h, m = 0) => new Date(2026, 9, d, h, m);
const NOW = at(12, 12); // Mon 12 Oct 2026, 12:00
const plant = (id, interval, lastWatered, extra = {}) => ({
  id,
  name: id,
  wateringIntervalDays: interval,
  lastWateredAt: lastWatered ? lastWatered.toISOString() : null,
  ...extra,
});
const perPlant = { wateringReminders: true, notificationStyle: 'perPlant', quietHours: false };

describe('per-plant reminders', () => {
  it('fires when the plant becomes due', () => {
    const [r] = planReminders([plant('fern', 3, at(11, 15))], perPlant, NOW);
    expect(r.date).toEqual(at(14, 15));
    expect(r.title).toMatch(/fern/i);
    expect(r.data).toEqual({ plantId: 'fern' });
  });

  it('moves a reminder that falls in quiet hours to 8am', () => {
    const [r] = planReminders([plant('fern', 3, at(11, 23))], { ...perPlant, quietHours: true }, NOW);
    expect(r.date).toEqual(at(15, 8));
    const [early] = planReminders([plant('ivy', 3, at(11, 6))], { ...perPlant, quietHours: true }, NOW);
    expect(early.date).toEqual(at(14, 8));
  });

  it('keeps the exact due time when quiet hours are off', () => {
    const [r] = planReminders([plant('fern', 3, at(11, 23))], perPlant, NOW);
    expect(r.date).toEqual(at(14, 23));
  });

  it('reminds about an overdue plant once, next morning at 9', () => {
    const [r] = planReminders([plant('fern', 2, at(5, 10))], perPlant, NOW);
    expect(r.date).toEqual(at(13, 9));
  });

  it('skips plants with no schedule or never watered', () => {
    expect(planReminders([plant('a', null, at(11, 9)), plant('b', 7, null)], perPlant, NOW)).toEqual([]);
  });

  it('schedules nothing when reminders are off', () => {
    expect(planReminders([plant('fern', 3, at(11, 15))], { ...perPlant, wateringReminders: false }, NOW)).toEqual([]);
  });

  it('caps the number of pending notifications (iOS keeps at most 64)', () => {
    const many = Array.from({ length: 100 }, (_, i) => plant(`p${i}`, 1 + (i % 20), at(11, 10)));
    const plan = planReminders(many, perPlant, NOW);
    expect(plan).toHaveLength(MAX_REMINDERS);
    // Soonest first, so the cap drops the furthest-away ones.
    const times = plan.map(r => r.date.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});

describe('daily digest', () => {
  const digest = { ...perPlant, notificationStyle: 'digest' };

  it('sends one 9am summary per day that has plants due', () => {
    const plants = [plant('fern', 2, at(11, 15)), plant('ivy', 2, at(11, 18)), plant('cactus', 5, at(11, 9))];
    const plan = planReminders(plants, digest, NOW);
    expect(plan[0].date).toEqual(at(13, 9));
    expect(plan[0].body).toMatch(/fern/);
    expect(plan[0].body).toMatch(/ivy/);
    expect(plan.every(r => r.date.getHours() === 9)).toBe(true);
    // Ids are per day, never per plant.
    expect(new Set(plan.map(r => r.id)).size).toBe(plan.length);
  });

  it('keeps an unwatered plant in later digests (it stays thirsty until watered)', () => {
    const plan = planReminders([plant('fern', 2, at(11, 15))], digest, NOW);
    expect(plan.length).toBeGreaterThan(1);
    expect(plan.every(r => r.body.includes('fern'))).toBe(true);
  });

  it("doesn't send today's digest once 9am has passed", () => {
    const plan = planReminders([plant('fern', 1, at(10, 9))], digest, NOW);
    expect(plan[0].date).toEqual(at(13, 9));
  });
});
