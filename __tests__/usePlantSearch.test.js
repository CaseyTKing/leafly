// M5: editing the query down to < 2 characters mid-search must not leave
// the spinner stuck on.
import { renderHook, act } from '@testing-library/react-native';
import { usePlantSearch } from '../static/usePlantSearch';
import { searchPlants } from '../static/perenual';

jest.mock('../static/perenual', () => ({ searchPlants: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers();
  searchPlants.mockReset().mockResolvedValue([{ id: 1, common_name: 'Monstera' }]);
});
afterEach(() => jest.useRealTimers());

it('stops loading when the query is cut back to one character', async () => {
  const hook = await renderHook(({ q }) => usePlantSearch(q), { initialProps: { q: 'mo' } });
  expect(hook.result.current.loading).toBe(true);

  await hook.rerender({ q: 'm' });
  await act(async () => jest.advanceTimersByTime(1000));
  expect(hook.result.current.loading).toBe(false);
  expect(hook.result.current.results).toEqual([]);
});

it('stops loading for a whitespace-only query', async () => {
  const hook = await renderHook(({ q }) => usePlantSearch(q), { initialProps: { q: 'mon' } });
  await hook.rerender({ q: '   ' });
  await act(async () => jest.advanceTimersByTime(1000));
  expect(hook.result.current.loading).toBe(false);
});

it('returns results for a 2+ character query', async () => {
  const hook = await renderHook(({ q }) => usePlantSearch(q), { initialProps: { q: 'mon' } });
  await act(async () => jest.advanceTimersByTime(1000));
  expect(hook.result.current.loading).toBe(false);
  expect(hook.result.current.results).toEqual([{ id: 1, common_name: 'Monstera' }]);
});
