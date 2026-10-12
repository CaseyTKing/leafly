// M4: tapping a search result twice adds one plant, and a failed details
// request tells the user instead of failing silently.
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react-native';
// RNTL internal: the same handler lookup fireEvent uses.
import { findEventHandler } from '@testing-library/react-native/dist/events/propagation';
import PlantsScreen from '../screens/plants';
import { getPlantDetails } from '../static/perenual';

const mockAddPlant = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});
jest.mock('../static/settingsStore', () => {
  const styles = new Proxy({}, { get: () => ({}) });
  const colors = new Proxy({}, { get: () => '#000' });
  return {
    useStyles: () => styles,
    useThemeColors: () => colors,
    useSettings: () => ({ settings: { subscriptionPlan: mockPlan.current } }),
  };
});
const mockPlan = { current: 'pro' };
const mockPlants = { current: [] };
jest.mock('../static/plantsStore', () => ({
  usePlants: () => ({ plants: mockPlants.current, addPlant: mockAddPlant, setPlantLocation: jest.fn(), syncStatus: 'synced' }),
}));
jest.mock('../static/usePlantSearch', () => ({
  usePlantSearch: () => ({
    results: [{ id: 7, common_name: 'Monstera', type: 'vine' }],
    loading: false,
    clearResults: jest.fn(),
  }),
}));
jest.mock('../static/perenual', () => ({ getPlantDetails: jest.fn() }));
jest.mock('../static/aeroBackdrop', () => ({ AeroBackdrop: () => null }));

beforeEach(() => {
  getPlantDetails.mockReset();
  mockAddPlant.mockClear();
  mockPlan.current = 'pro';
  mockPlants.current = [];
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

async function openResults() {
  await render(<PlantsScreen />);
  await fireEvent.changeText(screen.getByPlaceholderText('Search to add a plant...'), 'mon');
}

it('adds one plant when a result is tapped twice quickly', async () => {
  let resolveDetails;
  getPlantDetails.mockReturnValue(new Promise(r => (resolveDetails = r)));
  await openResults();

  // Two taps in the same frame (before React re-renders the row as busy).
  // fireEvent wraps each press in its own act(), so look up the row's press
  // handler the same way it does and call it twice inside one act().
  const { handler: press } = findEventHandler(screen.getByText('Monstera'), 'press', { bubbles: true });
  await act(async () => {
    press();
    press();
    resolveDetails({ id: 7, common_name: 'Monstera' });
  });

  expect(mockAddPlant).toHaveBeenCalledTimes(1);
});

it('tells the user when the plant could not be added', async () => {
  getPlantDetails.mockRejectedValue(new Error('Request failed: 429'));
  await openResults();
  await fireEvent.press(screen.getByText('Monstera'));

  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith("Couldn't add plant", expect.any(String)));
  expect(mockAddPlant).not.toHaveBeenCalled();
});

describe('M7: plan limits', () => {
  it('stops a 4th plant on the free plan and points to the plans', async () => {
    mockPlan.current = 'free';
    mockPlants.current = [1, 2, 3].map(i => ({ id: `p${i}`, name: `P${i}`, location: null }));
    getPlantDetails.mockResolvedValue({ id: 7, common_name: 'Monstera' });
    await openResults();
    await fireEvent.press(screen.getByText('Monstera'));

    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Plant limit reached', expect.any(String), expect.any(Array)));
    expect(mockAddPlant).not.toHaveBeenCalled();
    expect(getPlantDetails).not.toHaveBeenCalled();
  });

  it('allows a 4th plant on a paid plan', async () => {
    mockPlan.current = 'pro';
    mockPlants.current = [1, 2, 3].map(i => ({ id: `p${i}`, name: `P${i}`, location: null }));
    getPlantDetails.mockResolvedValue({ id: 7, common_name: 'Monstera' });
    await openResults();
    await fireEvent.press(screen.getByText('Monstera'));
    await waitFor(() => expect(mockAddPlant).toHaveBeenCalledTimes(1));
  });
});
