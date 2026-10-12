import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './authStore';
import { usePlants } from './plantsStore';
import { useSettings } from './settingsStore';
import { planReminders } from './reminders';
import {
  hasNotificationPermission,
  replaceScheduledReminders,
  cancelAllReminders,
} from './notifications';
import { logError } from './log';

// Keeps the phone's scheduled watering reminders in step with the plants and
// Notifications settings. Mounted once, near the root (App.js).
//
// Rescheduling is debounced, and runs again whenever the app comes back to
// the front (so "overdue" reminders move to the next morning). Signed out,
// or reminders off: everything is cancelled. Never asks for permission —
// that only happens when the user turns reminders on (useReminderToggle).

const RESCHEDULE_DEBOUNCE_MS = 1000;

export function useReminders() {
  const { signedIn, uid } = useAuth();
  const { plants, hydrated: plantsHydrated } = usePlants();
  const { settings, hydrated: settingsHydrated } = useSettings();
  const [foregroundCount, setForegroundCount] = useState(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setForegroundCount(n => n + 1);
    });
    return () => sub.remove();
  }, []);

  const { wateringReminders, notificationStyle, quietHours } = settings;

  useEffect(() => {
    if (!signedIn || !uid) {
      cancelAllReminders().catch(err => logError('reminders', err));
      return;
    }
    if (!plantsHydrated || !settingsHydrated) return;

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const plan = (await hasNotificationPermission())
          ? planReminders(plants, { wateringReminders, notificationStyle, quietHours })
          : [];
        if (active) await replaceScheduledReminders(plan);
      } catch (err) {
        logError('reminders', err);
      }
    }, RESCHEDULE_DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    signedIn,
    uid,
    plants,
    plantsHydrated,
    settingsHydrated,
    wateringReminders,
    notificationStyle,
    quietHours,
    foregroundCount,
  ]);
}
