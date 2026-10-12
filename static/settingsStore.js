import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { makeStyles, PALETTES } from './styles';
import { useAuth } from './authStore';
import { syncSettings } from './cloudMirror';
import { mergeSettings, sameSettings } from './sync';
import { useSyncedState } from './useSyncedState';
import { settingsKey as keyFor, LEGACY_SETTINGS_KEY as LEGACY_KEY } from './userScope';

// Persisted to AsyncStorage, namespaced by the signed-in user's uid so a
// second account on the same device doesn't inherit the first user's
// preferences. The `anon` bucket backs the signed-out / "Developer: Skip"
// path.
//
// Synced with `users/{uid}.settings` in Firestore as one object: every
// change stamps `updatedAt`, and the newer copy wins (see sync.js and
// useSyncedState.js).

export const DEFAULT_SETTINGS = {
  /* Measurements */
  tempUnit: 'C',
  moistureFormat: 'percent',
  dateFormat: 'DMY',
  /* Notifications */
  wateringReminders: true,
  sensorAlerts: true,
  quietHours: false,
  notificationStyle: 'perPlant',
  /* Preferences */
  theme: 'light',
  sortBy: 'needsWater',
  defaultFilter: 'all',
  location: '',
  /* Subscription — shown on the Shop screen; no billing backend yet */
  subscriptionPlan: 'free',
};

const parseSettings = v =>
  v && typeof v === 'object' && !Array.isArray(v) ? { ...DEFAULT_SETTINGS, ...v } : null;
// Fill in keys added since the winning copy was written.
const mergeWithDefaults = (local, remote) => ({ ...DEFAULT_SETTINGS, ...mergeSettings(local, remote) });

// Two contexts, not one: tutorial step changes on every "Next" tap while
// touring, and settings changes fire on every keystroke in the Location
// field. Keeping tutorial state out of the settings value means neither one
// re-renders every useStyles()/useThemeColors() consumer in the app for the
// other's changes.
const SettingsContext = createContext(null);
const TutorialContext = createContext(null);

export function SettingsProvider({ children }) {
  const { uid, initializing } = useAuth();
  const storageKey = useMemo(() => keyFor(uid), [uid]);

  const { value: settings, setValue, hydrated, flush } = useSyncedState({
    uid,
    initializing,
    storageKey,
    legacyKey: LEGACY_KEY,
    initial: DEFAULT_SETTINGS,
    anonDefault: DEFAULT_SETTINGS,
    emptyValue: DEFAULT_SETTINGS,
    parse: parseSettings,
    merge: mergeWithDefaults,
    same: sameSettings,
    sync: syncSettings,
    // Debounced so rapid-fire changes — typing in the Location field,
    // tapping through options — collapse into one AsyncStorage write.
    persistDelayMs: 400,
  });

  // Global tutorial overlay state — lives here (not on the Settings screen)
  // so it can be started from anywhere, e.g. right after signup.
  // null = closed; otherwise the current step index.
  const [tutorialStep, setTutorialStep] = useState(null);

  const theme = settings.theme === 'dark' ? 'dark' : 'light';
  const colors = PALETTES[theme];
  const styles = useMemo(() => makeStyles(colors), [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  // Every change is stamped so the newest copy wins when syncing.
  const setSettings = useCallback(
    update =>
      setValue(prev => ({
        ...(typeof update === 'function' ? update(prev) : update),
        updatedAt: Date.now(),
      })),
    [setValue]
  );

  // curried setter: setSetting('tempUnit')('F')
  const setSetting = useCallback(
    key => val => setSettings(prev => ({ ...prev, [key]: val })),
    [setSettings]
  );

  const settingsValue = useMemo(
    () => ({ settings, hydrated, theme, colors, styles, setSettings, setSetting, flush }),
    [settings, hydrated, theme, colors, styles, setSettings, setSetting, flush]
  );

  const startTutorial = useCallback(() => setTutorialStep(0), []);
  const endTutorial = useCallback(() => setTutorialStep(null), []);

  const tutorialValue = useMemo(
    () => ({ tutorialStep, setTutorialStep, startTutorial, endTutorial }),
    [tutorialStep, startTutorial, endTutorial]
  );

  return (
    <SettingsContext.Provider value={settingsValue}>
      <TutorialContext.Provider value={tutorialValue}>
        {children}
      </TutorialContext.Provider>
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within <SettingsProvider>');
  return ctx;
}

export function useTutorial() {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error('useTutorial must be used within <SettingsProvider>');
  return ctx;
}

// Convenience hooks for the common cases
export function useStyles() {
  return useSettings().styles;
}

export function useThemeColors() {
  return useSettings().colors;
}
