import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { makeStyles, PALETTES } from './styles';
import { useAuth } from './authStore';
import { pullUserData, pushUserField } from './cloudMirror';
import { settingsKey as keyFor, LEGACY_SETTINGS_KEY as LEGACY_KEY } from './userScope';

// Persisted to AsyncStorage, namespaced by the signed-in user's uid so a
// second account on the same device doesn't inherit the first user's
// preferences. The `anon` bucket backs the signed-out / "Developer: Skip"
// path.
//
// AsyncStorage is the source of truth; `users/{uid}.settings` in Firestore
// is a best-effort mirror — pulled once when a device has no local copy
// yet, pushed (debounced) on every change after that.
const MIRROR_DEBOUNCE_MS = 1500;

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

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  // The key `settings` was actually loaded from — writes target this, not
  // `storageKey`, so an in-flight account switch can't persist one user's
  // preferences into another user's bucket.
  const [scope, setScope] = useState(null);
  // Skip the mirror push triggered by hydrate's own `setSettings` (see the
  // matching note in plantsStore.js).
  const skipNextMirror = useRef(false);

  // Global tutorial overlay state — lives here (not on the Settings screen)
  // so it can be started from anywhere, e.g. right after signup.
  // null = closed; otherwise the current step index.
  const [tutorialStep, setTutorialStep] = useState(null);

  // (Re)load whenever the active user changes.
  useEffect(() => {
    if (initializing) return;
    let active = true;
    setHydrated(false);

    (async () => {
      let raw = null;
      try {
        raw = await AsyncStorage.getItem(storageKey);
        if (raw == null) {
          // One-time move of the old global blob into the first scope that
          // asks for it, then retire the legacy key.
          const legacy = await AsyncStorage.getItem(LEGACY_KEY);
          if (legacy != null) {
            await AsyncStorage.setItem(storageKey, legacy);
            await AsyncStorage.removeItem(LEGACY_KEY);
            raw = legacy;
          }
        }
      } catch {
        // fall through to defaults
      }
      // Nothing local for this user on this device — try the cloud mirror
      // before falling back to defaults. Not for the anon/dev bucket.
      let cloudSettings = null;
      if (raw == null && uid) {
        const data = await pullUserData(uid);
        if (data && data.settings && typeof data.settings === 'object') {
          cloudSettings = data.settings;
        }
      }

      if (!active) return;
      let next = DEFAULT_SETTINGS;
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            next = { ...DEFAULT_SETTINGS, ...parsed };
          }
        } catch {
          // keep defaults
        }
      } else if (cloudSettings) {
        next = { ...DEFAULT_SETTINGS, ...cloudSettings };
      }
      skipNextMirror.current = true;
      setSettings(next);
      setScope(storageKey);
      setHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, [storageKey, initializing, uid]);

  // Persist on change (once this scope has loaded), debounced so rapid-fire
  // changes — typing in the Location field, tapping through options — collapse
  // into one AsyncStorage write instead of one per keystroke/tap.
  useEffect(() => {
    if (!hydrated || !scope) return;
    const timer = setTimeout(() => {
      AsyncStorage.setItem(scope, JSON.stringify(settings)).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [settings, hydrated, scope]);

  // Mirror up to Firestore, debounced. `scope !== storageKey` means an
  // account switch is mid-flight — skip so we never write one user's
  // preferences into another's doc.
  useEffect(() => {
    if (!hydrated || !uid || scope !== storageKey) return;
    if (skipNextMirror.current) {
      skipNextMirror.current = false;
      return;
    }
    const timer = setTimeout(() => {
      pushUserField(uid, 'settings', settings);
    }, MIRROR_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [settings, hydrated, uid, scope, storageKey]);

  const theme = settings.theme === 'dark' ? 'dark' : 'light';
  const colors = PALETTES[theme];
  const styles = useMemo(() => makeStyles(colors), [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  // curried setter: setSetting('tempUnit')('F')
  const setSetting = useCallback(
    key => val => setSettings(prev => ({ ...prev, [key]: val })),
    []
  );

  const settingsValue = useMemo(
    () => ({ settings, hydrated, theme, colors, styles, setSettings, setSetting }),
    [settings, hydrated, theme, colors, styles, setSetting]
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
