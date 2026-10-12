import { useCallback, useEffect, useState } from 'react';
import { searchPlants } from './perenual';
import { logError } from './log';

// Search-as-you-type against Perenual for the My Plants "add" box:
// debounced, with superseded requests aborted. The debounce is fairly long
// because every request spends the app's one shared Perenual quota.
const SEARCH_DEBOUNCE_MS = 700;
export function usePlantSearch(query) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    // Skip 1-character queries — they return large, low-value result sets
    // and cost a full round-trip for basically every keystroke.
    if (trimmed.length < 2) {
      setResults([]);
      // A search may have been mid-flight; its cleanup stopped it from
      // clearing the spinner, so do it here.
      setLoading(false);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const data = await searchPlants(trimmed, { signal: controller.signal });
        if (active) setResults(data ?? []);
      } catch (err) {
        if (err.name === 'AbortError') return; // superseded by a newer search
        logError('plantSearch', err);
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
      // Cancel the in-flight request (if any) so it stops competing for
      // bandwidth with whatever search supersedes it.
      controller.abort();
    };
  }, [query]);

  const clearResults = useCallback(() => setResults([]), []);
  return { results, loading, clearResults };
}
