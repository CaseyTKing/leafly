import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { useSettings } from './settingsStore';
import { hasNotificationPermission, requestNotificationPermission } from './notifications';

// The "Watering reminders" switch, shared by Settings and the tutorial.
// Turning it on is the one place Leafly asks for notification permission —
// in context, when the user has just said they want reminders. If they
// refuse (or refused before), the switch stays off and they're offered the
// system Settings.
//
// `blocked` is true when reminders are switched on but the phone won't
// deliver them (permission off), so the UI can say so.
export function useReminderToggle() {
  const { settings, setSetting } = useSettings();
  const [permitted, setPermitted] = useState(true);

  const refresh = useCallback(() => {
    hasNotificationPermission().then(setPermitted).catch(() => setPermitted(false));
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', s => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const setWateringReminders = useCallback(
    async on => {
      if (!on) {
        setSetting('wateringReminders')(false);
        return;
      }
      const { granted, canAskAgain } = await requestNotificationPermission();
      setPermitted(granted);
      if (granted) {
        setSetting('wateringReminders')(true);
        return;
      }
      Alert.alert(
        'Notifications are off',
        canAskAgain
          ? 'Leafly needs permission to send watering reminders.'
          : 'Turn on notifications for Leafly in your phone’s Settings to get watering reminders.',
        canAskAgain
          ? [{ text: 'OK' }]
          : [
              { text: 'Not now', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]
      );
    },
    [setSetting]
  );

  return {
    wateringReminders: settings.wateringReminders,
    setWateringReminders,
    blocked: settings.wateringReminders && !permitted,
  };
}
