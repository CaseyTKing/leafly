// L3: the full Weather screen honours the °C/°F setting like the Dashboard.
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import WeatherScreen from '../screens/weather';

jest.mock('../static/aeroBackdrop', () => ({ AeroBackdrop: () => null }));
jest.mock('../static/settingsStore', () => ({
  useStyles: () => ({}),
  useSettings: () => ({ settings: { tempUnit: 'F' } }),
}));
jest.mock('../static/useWeather', () => ({
  ...jest.requireActual('../static/useWeather'),
  useWeather: () => ({
    weather: { current: { temperature_2m: 20, relative_humidity_2m: 50, precipitation: 0, wind_speed_10m: 2 } },
    loading: false,
    needsLocation: false,
    error: null,
  }),
}));

it('shows Fahrenheit when the user chose °F', async () => {
  await render(<WeatherScreen />);
  expect(screen.getByText('68°F')).toBeTruthy();
});
