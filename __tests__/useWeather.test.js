// H6: location permission is never requested on mount, denial falls back to
// the Settings location (or asks for one) instead of silent California
// weather, and coordinates are rounded before leaving the device.
import { renderHook, waitFor, act } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { useWeather, resetWeatherCache } from '../static/useWeather';

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));
const mockSettings = { location: '' };
jest.mock('../static/settingsStore', () => ({ useSettings: () => ({ settings: mockSettings }) }));

const WEATHER = { current: { temperature_2m: 12, relative_humidity_2m: 80, precipitation: 0, wind_speed_10m: 3 } };

function mockFetch() {
  global.fetch = jest.fn(async url => ({
    ok: true,
    json: async () =>
      url.includes('geocoding')
        ? { results: [{ latitude: 51.501, longitude: -0.1416, name: 'London' }] }
        : WEATHER,
  }));
}
const weatherUrls = () => fetch.mock.calls.map(c => c[0]).filter(u => u.includes('/v1/forecast'));

beforeEach(() => {
  resetWeatherCache?.();
  mockSettings.location = '';
  mockFetch();
  Location.getForegroundPermissionsAsync.mockReset().mockResolvedValue({ status: 'undetermined', canAskAgain: true });
  Location.requestForegroundPermissionsAsync.mockReset().mockImplementation(async () => {
    // Like the OS: once granted, later permission checks report it.
    Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
    return { status: 'granted' };
  });
  Location.getCurrentPositionAsync.mockReset().mockResolvedValue({
    coords: { latitude: 51.507351, longitude: -0.127758 },
  });
});

it('does not show the permission prompt just because the Dashboard mounted', async () => {
  const { result } = await renderHook(() => useWeather());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
});

it('never silently shows the hard-coded California fallback', async () => {
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false });
  const { result } = await renderHook(() => useWeather());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(weatherUrls().some(u => u.includes('latitude=37.42'))).toBe(false);
  expect(result.current.needsLocation).toBe(true);
});

it('uses the Settings location when device location is denied', async () => {
  mockSettings.location = 'SW1A 1AA';
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false });
  const { result } = await renderHook(() => useWeather());
  await waitFor(() => expect(result.current.weather).toEqual(WEATHER));
  expect(weatherUrls()[0]).toContain('latitude=51.5&longitude=-0.14');
  expect(result.current.place).toEqual({ source: 'settings', label: 'London' });
});

it('uses (rounded) device coordinates when permission was already granted', async () => {
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  const { result } = await renderHook(() => useWeather());
  await waitFor(() => expect(result.current.weather).toEqual(WEATHER));
  expect(weatherUrls()[0]).toContain('latitude=51.51&longitude=-0.13');
});

it('asks for permission only when the user taps "Use my location"', async () => {
  const { result } = await renderHook(() => useWeather());
  await waitFor(() => expect(result.current.needsLocation).toBe(true));
  await act(async () => result.current.requestLocation());
  expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(result.current.weather).toEqual(WEATHER));
});

describe('M6: weather refreshes', () => {
  const { AppState } = require('react-native');
  let appStateListener;
  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, fn) => {
      appStateListener = fn;
      return { remove: () => {} };
    });
    Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  });
  afterEach(() => jest.restoreAllMocks());

  it('refetches when the app returns to the foreground after 30+ minutes', async () => {
    // Shift the clock forward without freezing it (waitFor needs it moving).
    const realNow = Date.now.bind(Date);
    let offset = 0;
    jest.spyOn(Date, 'now').mockImplementation(() => realNow() + offset);
    const { result } = await renderHook(() => useWeather());
    await waitFor(() => expect(result.current.weather).toEqual(WEATHER));
    expect(weatherUrls()).toHaveLength(1);

    offset = 31 * 60 * 1000;
    await act(async () => appStateListener?.('active'));
    await waitFor(() => expect(weatherUrls()).toHaveLength(2));
  });

  it('does not refetch on foreground when the data is fresh', async () => {
    const { result } = await renderHook(() => useWeather());
    await waitFor(() => expect(result.current.weather).toEqual(WEATHER));
    await act(async () => appStateListener?.('active'));
    await new Promise(r => setTimeout(r, 50));
    expect(weatherUrls()).toHaveLength(1);
  });

  it('offers a manual refresh', async () => {
    const { result } = await renderHook(() => useWeather());
    await waitFor(() => expect(result.current.weather).toEqual(WEATHER));
    await act(async () => result.current.refresh?.());
    await waitFor(() => expect(weatherUrls()).toHaveLength(2));
  });
});
