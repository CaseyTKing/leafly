// M7: plan checks live in one place.
import { canAddPlant, hasCareHistory, planLimits } from '../static/shop';

it('free (Sprout) tracks up to 3 plants', () => {
  expect(canAddPlant([1, 2], 'free')).toBe(true);
  expect(canAddPlant([1, 2, 3], 'free')).toBe(false);
  expect(planLimits('free').maxPlants).toBe(3);
});

it('paid plans are unlimited', () => {
  expect(canAddPlant(new Array(50), 'pro')).toBe(true);
  expect(canAddPlant(new Array(50), 'max')).toBe(true);
});

it('unknown plans are treated as free', () => {
  expect(canAddPlant([1, 2, 3], 'gold')).toBe(false);
  expect(hasCareHistory('gold')).toBe(false);
});

it('care history is Grove and up', () => {
  expect(hasCareHistory('free')).toBe(false);
  expect(hasCareHistory('pro')).toBe(true);
  expect(hasCareHistory('max')).toBe(true);
});
