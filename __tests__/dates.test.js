// L7 follow-up: the "Date format" setting (DD/MM/YYYY vs MM/DD/YYYY) is used.
import { formatDate, formatLongDate } from '../static/dates';

const d = new Date(2026, 9, 5); // Mon 5 Oct 2026

it('formats numeric dates per the setting', () => {
  expect(formatDate(d, 'DMY')).toBe('05/10/2026');
  expect(formatDate(d, 'MDY')).toBe('10/05/2026');
});

it('defaults to day-first', () => {
  expect(formatDate(d, undefined)).toBe('05/10/2026');
});

it('accepts ISO strings and rejects junk', () => {
  expect(formatDate(d.toISOString(), 'DMY')).toBe('05/10/2026');
  expect(formatDate('not a date', 'DMY')).toBeNull();
  expect(formatDate(null, 'DMY')).toBeNull();
});

it('orders long dates the same way', () => {
  expect(formatLongDate(d, 'DMY')).toBe('Monday 5 October');
  expect(formatLongDate(d, 'MDY')).toBe('Monday, October 5');
});
