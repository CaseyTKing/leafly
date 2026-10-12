import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';

// Tapping a per-plant watering reminder opens that plant's Details screen
// (digest reminders just open the app). Also handles the tap that launched
// the app from closed.
export function useReminderTaps(navigationRef, signedIn) {
  useEffect(() => {
    if (!signedIn) return;

    const open = response => {
      const plantId = response?.notification?.request?.content?.data?.plantId;
      if (!plantId) return;
      // Handled — don't reopen it on the next launch or sign-in.
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
      // The navigator may still be mounting after a cold start.
      const go = () => {
        if (navigationRef.isReady()) navigationRef.navigate('Details', { plantId });
        else setTimeout(go, 100);
      };
      go();
    };

    Notifications.getLastNotificationResponseAsync()
      .then(open)
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [navigationRef, signedIn]);
}
