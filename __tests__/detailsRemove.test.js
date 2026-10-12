// M8: a plant can be removed from its Details screen (with confirmation).
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import DetailsScreen from '../screens/details';

const mockRemovePlant = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({ params: { plantId: 'p1' } }),
  useNavigation: () => ({ goBack: mockGoBack, setOptions: jest.fn(), navigate: jest.fn() }),
}));
function mockPlant() {
  return { id: 'p1', name: 'Fern', type: 'fern', wateringIntervalDays: 7, lastWateredAt: null };
}
let mockStorePlants = null;
jest.mock('../static/plantsStore', () => ({
  usePlants: () => ({ plants: mockStorePlants ?? [mockPlant()], removePlant: mockRemovePlant }),
}));
jest.mock('../static/settingsStore', () => {
  const styles = new Proxy({}, { get: () => ({}) });
  const colors = new Proxy({}, { get: () => '#000' });
  return {
    useStyles: () => styles,
    useThemeColors: () => colors,
    useSettings: () => ({ settings: mockSettingsValue }),
  };
});
const mockSettingsValue = { subscriptionPlan: 'free', moistureFormat: 'percent', dateFormat: 'DMY' };
jest.mock('../static/aeroBackdrop', () => ({ AeroBackdrop: () => null }));
jest.mock('../static/careChart', () => ({ CareHistoryChart: () => null }));

it('removes the plant after confirmation and goes back', async () => {
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => buttons.find(b => b.text === 'Remove').onPress());
  await render(<DetailsScreen />);
  await fireEvent.press(screen.getByText('Remove plant'));
  expect(mockRemovePlant).toHaveBeenCalledWith('p1');
  expect(mockGoBack).toHaveBeenCalled();
});

it('shows the current store copy of the plant, not a snapshot', async () => {
  mockStorePlants = [{ ...mockPlant(), name: 'Renamed fern' }];
  await render(<DetailsScreen />);
  expect(screen.getByText('Renamed fern')).toBeTruthy();
});

describe('Date format setting', () => {
  it('shows last-watered and next-watering dates in the chosen format', async () => {
    mockSettingsValue.dateFormat = 'MDY';
    mockStorePlants = [{ ...mockPlant(), lastWateredAt: new Date(2026, 9, 5, 12).toISOString(), wateringIntervalDays: 7 }];
    await render(<DetailsScreen />);
    expect(screen.getByText('10/05/2026')).toBeTruthy();
    expect(screen.getByText('10/12/2026')).toBeTruthy();
  });
});
