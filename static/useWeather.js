import { useEffect, useState } from 'react';
import * as Location from 'expo-location';

// Current-conditions weather from Open-Meteo, using the device location
// when permission is granted and falling back to a default otherwise.
// Shared by the Weather screen and the Dashboard.

const FALLBACK = { latitude: 37.421998, longitude: -122.084 };
const LOCATION_TIMEOUT_MS = 5000;
const REQUEST_TIMEOUT_MS = 8000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Timed out')), ms)),
  ]);
}

// Open-Meteo always returns °C; convert + format per the user's tempUnit setting.
export function formatTemperature(celsius, unit) {
  const value = unit === 'F' ? celsius * 9 / 5 + 32 : celsius;
  return `${Math.round(value)}°${unit === 'F' ? 'F' : 'C'}`;
}

// Module-level cache so the Dashboard's weather card and the standalone
// Weather screen — both mounted at once once either tab has been visited —
// share one network request (and one location-permission prompt) instead of
// each hook instance fetching independently. Cleared on failure so a later
// mount gets a fresh retry rather than being stuck replaying an old error.
let weatherRequest = null;

function fetchWeather() {
  if (!weatherRequest) {
    weatherRequest = (async () => {
      let { latitude, longitude } = FALLBACK;

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          // A slow GPS fix shouldn't hold up the weather card — fall back to
          // the default coordinates rather than let this hang.
          const { coords } = await withTimeout(
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            LOCATION_TIMEOUT_MS
          );
          latitude = coords.latitude;
          longitude = coords.longitude;
        }
      } catch (e) {
        // Location lookup failed or timed out — quietly use the fallback coordinates.
      }

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
        `&wind_speed_unit=ms`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      let res;
      try {
        res = await fetch(url, { signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
      return res.json();
    })().catch(err => {
      weatherRequest = null;
      throw err;
    });
  }
  return weatherRequest;
}

export function useWeather() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    fetchWeather()
      .then(data => {
        if (active) setWeather(data);
      })
      .catch(e => {
        if (active) setError(e.message ?? 'Failed to load weather');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { weather, loading, error };
}
