// Date display, following the user's "Date format" setting
// (settings.dateFormat: 'DMY' = DD/MM/YYYY, 'MDY' = MM/DD/YYYY).

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad = n => String(n).padStart(2, '0');

function toDate(value) {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "05/10/2026" (DMY) or "10/05/2026" (MDY); null for a missing/bad date. */
export function formatDate(value, format) {
  const d = toDate(value);
  if (!d) return null;
  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  return format === 'MDY' ? `${month}/${day}/${d.getFullYear()}` : `${day}/${month}/${d.getFullYear()}`;
}

/** "Monday 5 October" (DMY) or "Monday, October 5" (MDY). */
export function formatLongDate(value, format) {
  const d = toDate(value);
  if (!d) return null;
  const weekday = WEEKDAYS[d.getDay()];
  const month = MONTHS[d.getMonth()];
  return format === 'MDY' ? `${weekday}, ${month} ${d.getDate()}` : `${weekday} ${d.getDate()} ${month}`;
}
