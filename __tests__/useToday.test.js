// L5: "today" moves on at midnight and when the app is reopened next day,
// so watering statuses and the header date don't go stale.
import { AppState } from 'react-native';
import { renderHook, act } from '@testing-library/react-native';
import { useToday } from '../static/useToday';

let listener;
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 9, 12, 23, 59, 0));
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, fn) => {
    listener = fn;
    return { remove: () => {} };
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('rolls over at midnight while the app is open', async () => {
  const { result } = await renderHook(() => useToday());
  expect(result.current.getDate()).toBe(12);
  await act(async () => jest.advanceTimersByTime(2 * 60 * 1000));
  expect(result.current.getDate()).toBe(13);
});

it('updates when the app returns to the foreground on a later day', async () => {
  const { result } = await renderHook(() => useToday());
  jest.setSystemTime(new Date(2026, 9, 14, 9, 0, 0));
  await act(async () => listener('active'));
  expect(result.current.getDate()).toBe(14);
});
