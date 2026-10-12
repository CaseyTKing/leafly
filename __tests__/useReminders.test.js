// H5: scheduled reminders always match the plants and settings — nothing
// duplicated or left behind — and are cleared on sign-out.
import { renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { useReminders } from '../static/useReminders';

const mockState = {
  auth: { signedIn: true, uid: 'u1' },
  plants: [],
  settings: { wateringReminders: true, notificationStyle: 'perPlant', quietHours: false },
};
jest.mock('../static/authStore', () => ({ useAuth: () => mockState.auth }));
jest.mock('../static/plantsStore', () => ({ usePlants: () => ({ plants: mockState.plants, hydrated: true }) }));
jest.mock('../static/settingsStore', () => ({ useSettings: () => ({ settings: mockState.settings, hydrated: true }) }));

const DAY = 86400000;
// Rescheduling is debounced by 1 s.
const WAIT = { timeout: 3000 };
const plant = (id, interval, wateredDaysAgo) => ({
  id,
  name: id,
  wateringIntervalDays: interval,
  lastWateredAt: new Date(Date.now() - wateredDaysAgo * DAY).toISOString(),
});
const scheduledIds = () => Notifications.scheduleNotificationAsync.mock.calls.map(c => c[0].identifier);

beforeEach(() => {
  jest.clearAllMocks();
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
  mockState.auth = { signedIn: true, uid: 'u1' };
  mockState.plants = [plant('fern', 3, 1), plant('ivy', 7, 2)];
  mockState.settings = { wateringReminders: true, notificationStyle: 'perPlant', quietHours: false };
});

it('schedules one reminder per plant, replacing anything scheduled before', async () => {
  await renderHook(() => useReminders());
  await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2), WAIT);
  expect(scheduledIds().sort()).toEqual(['water-fern', 'water-ivy']);
  // Cancel-then-schedule: the cancel happens before the new ones.
  const cancelOrder = Notifications.cancelAllScheduledNotificationsAsync.mock.invocationCallOrder[0];
  const firstSchedule = Notifications.scheduleNotificationAsync.mock.invocationCallOrder[0];
  expect(cancelOrder).toBeLessThan(firstSchedule);
});

it('drops a removed plant’s reminder when plants change', async () => {
  const hook = await renderHook(() => useReminders());
  await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2), WAIT);
  jest.clearAllMocks();
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });

  mockState.plants = [mockState.plants[0]];
  await hook.rerender();
  await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1), WAIT);
  expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  expect(scheduledIds()).toEqual(['water-fern']);
});

it('schedules nothing without notification permission (and never asks by itself)', async () => {
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
  await renderHook(() => useReminders());
  await waitFor(() => expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled(), WAIT);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});

it('cancels everything when the user signs out', async () => {
  mockState.auth = { signedIn: false, uid: null };
  await renderHook(() => useReminders());
  await waitFor(() => expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled(), WAIT);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('cancels everything when reminders are switched off', async () => {
  mockState.settings = { ...mockState.settings, wateringReminders: false };
  await renderHook(() => useReminders());
  await waitFor(() => expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled(), WAIT);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});
