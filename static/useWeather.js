import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Location from 'expo-location';
import { useSettings } from './settingsStore';

// Current-conditions weather from Open-Meteo. Shared by the Weather screen
// and the Dashboard.
//
// Where the weather is for, in order:
//   1. The device location — only if permission was ALREADY granted. We never
//      show the OS prompt on our own; the user taps "Use my location"
//      (`requestLocation`) so they know why it's being asked.
//   2. The town/postcode in Settings → Preferences, geocoded via Open-Meteo.
//   3. Neither: `needsLocation` is true and the UI asks the user to set one,
//      rather than quietly showing weather for somewhere else.
// Coordinates are rounded to 2 decimals (~1 km) before leaving the device.

const LOCATION_TIMEOUT_MS = 5000;
const REQUEST_TIMEOUT_MS = 8000;
const LOCATION_SETTING_DEBOUNCE_MS = 800;
// Conditions older than this are refetched — on the next mount, and when
// the app comes back to the foreground (apps often stay in memory for days).
const MAX_AGE_MS = 30 * 60 * 1000;

const round2 = n => Math.round(n * 100) / 100;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Open-Meteo always returns °C; convert + format per the user's tempUnit setting.
export function formatTemperature(celsius, unit) {
  const value = unit === 'F' ? celsius * 9 / 5 + 32 : celsius;
  return `${Math.round(value)}°${unit === 'F' ? 'F' : 'C'}`;
}

async function deviceCoords() {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const { coords } = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      LOCATION_TIMEOUT_MS
    );
    return { latitude: coords.latitude, longitude: coords.longitude };
  } catch {
    return null; // slow fix or lookup failure — try the Settings location
  }
}

// Town or postcode → coordinates. GeoNames (behind Open-Meteo) knows UK
// outward codes ("SW1A") rather than full postcodes, so retry with the
// first word if the full string finds nothing.
async function geocode(query) {
  const attempts = [query];
  const first = query.split(/\s+/)[0];
  if (first && first !== query) attempts.push(first);
  for (const name of attempts) {
    const json = await fetchJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&format=json`
    );
    const hit = json?.results?.[0];
    if (hit) return { latitude: hit.latitude, longitude: hit.longitude, label: hit.name };
  }
  return null;
}

async function loadWeather(locationSetting) {
  let place = null;
  let coords = await deviceCoords();
  if (coords) {
    place = { source: 'device', label: 'Your location' };
  } else if (locationSetting) {
    const hit = await geocode(locationSetting);
    if (hit) {
      coords = hit;
      place = { source: 'settings', label: hit.label };
    }
  }
  if (!coords) return { weather: null, place: null, needsLocation: true };

  const weather = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${round2(coords.latitude)}&longitude=${round2(coords.longitude)}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
      `&wind_speed_unit=ms`
  );
  return { weather, place, needsLocation: false };
}

// Module-level cache so the Dashboard's weather card and the standalone
// Weather screen share one request per location. Entries expire after
// MAX_AGE_MS; failures aren't cached, so a later mount retries.
// `resetWeatherCache` also tells every mounted hook to reload (e.g. after the
// user grants location access on one screen, or pulls to refresh).
const cache = new Map(); // locationSetting → { request, fetchedAt }
const listeners = new Set();

const isStale = entry => Date.now() - entry.fetchedAt > MAX_AGE_MS;

function fetchWeather(locationSetting) {
  const cached = cache.get(locationSetting);
  if (cached && !isStale(cached)) return cached.request;
  const request = loadWeather(locationSetting).catch(err => {
    cache.delete(locationSetting);
    throw err;
  });
  cache.set(locationSetting, { request, fetchedAt: Date.now() });
  return request;
}

export function resetWeatherCache() {
  cache.clear();
  listeners.forEach(fn => fn());
}

// On return to the foreground, drop stale entries and reload. Each mounted
// hook listens; after the first one resets, the rest find nothing stale.
function onForeground(state) {
  if (state === 'active' && [...cache.values()].some(isStale)) resetWeatherCache();
}

function useDebounced(value, ms) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

export function useWeather() {
  const { settings } = useSettings();
  // Debounced: the Settings field updates on every keystroke.
  const locationSetting = useDebounced((settings.location ?? '').trim(), LOCATION_SETTING_DEBOUNCE_MS);
  const [reloadCount, setReloadCount] = useState(0);
  const [state, setState] = useState({
    weather: null,
    place: null,
    needsLocation: false,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const reload = () => setReloadCount(n => n + 1);
    listeners.add(reload);
    const sub = AppState.addEventListener('change', onForeground);
    return () => {
      listeners.delete(reload);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setState(s => ({ ...s, loading: true }));
    fetchWeather(locationSetting)
      .then(result => {
        if (active) setState({ ...result, loading: false, error: null });
      })
      .catch(e => {
        if (active) {
          setState({
            weather: null,
            place: null,
            needsLocation: false,
            loading: false,
            error: e?.message ?? 'Failed to load weather',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [locationSetting, reloadCount]);

  // Called from a "Use my location" button. If the user has already said no
  // and iOS/Android won't ask again, send them to the app's system settings.
  const requestLocation = useCallback(async () => {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.status !== 'granted' && current.canAskAgain === false) {
      Linking.openSettings();
      return;
    }
    await Location.requestForegroundPermissionsAsync();
    resetWeatherCache();
  }, []);

  // Pull-to-refresh / retry.
  const refresh = useCallback(() => resetWeatherCache(), []);

  return { ...state, requestLocation, refresh };
}
