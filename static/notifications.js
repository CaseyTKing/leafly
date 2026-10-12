import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// The device side of watering reminders: permission, the Android channel,
// and replacing Leafly's scheduled notifications with a new plan (built by
// static/reminders.js).

const CHANNEL_ID = 'watering';

// Show reminders even if they arrive while Leafly is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelReady = null;
function ensureChannel() {
  if (Platform.OS !== 'android') return Promise.resolve();
  channelReady ??= Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Watering reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  return channelReady;
}

export async function hasNotificationPermission() {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

/**
 * Ask for permission — only call this from a user action (turning reminders
 * on). Returns { granted, canAskAgain }.
 */
export async function requestNotificationPermission() {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return { granted: true, canAskAgain: true };
  if (current.canAskAgain === false) return { granted: false, canAskAgain: false };
  const res = await Notifications.requestPermissionsAsync();
  return { granted: res.granted, canAskAgain: res.canAskAgain !== false };
}

/**
 * Make the scheduled notifications exactly match `plan`: everything Leafly
 * scheduled before is cancelled first, so nothing is duplicated or left
 * behind for a watered or removed plant.
 */
export async function replaceScheduledReminders(plan) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!plan.length) return;
  await ensureChannel();
  for (const r of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, data: r.data },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: r.date,
        channelId: CHANNEL_ID,
      },
    });
  }
}

/** Sign-out etc.: one user's reminders must never fire for the next. */
export function cancelAllReminders() {
  return Notifications.cancelAllScheduledNotificationsAsync();
}
