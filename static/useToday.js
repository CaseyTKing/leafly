import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const dayKey = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * The current date, as a Date that changes identity once per calendar day:
 * at local midnight while the app is open, and on returning to the
 * foreground on a later day. Use it as a memo dependency (and pass it as
 * `now`) for anything that depends on today's date.
 */
export function useToday() {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => setToday(prev => (dayKey(prev) === dayKey(new Date()) ? prev : new Date()));

    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = setTimeout(refresh, nextMidnight - now + 1000);

    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [today]);

  return today;
}
