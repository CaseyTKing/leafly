// M11: a render error shows a recovery screen instead of a blank app.
import React from 'react';
import { Text } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ErrorBoundary } from '../static/errorBoundary';

let shouldThrow = true;
function Flaky() {
  if (shouldThrow) throw new Error('boom');
  return <Text>all good</Text>;
}

it('shows a fallback and recovers on "Try again"', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await render(
    <ErrorBoundary>
      <Flaky />
    </ErrorBoundary>
  );
  expect(screen.getByText('Something went wrong')).toBeTruthy();

  shouldThrow = false;
  await fireEvent.press(screen.getByText('Try again'));
  expect(screen.getByText('all good')).toBeTruthy();
});
