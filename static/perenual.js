import AsyncStorage from '@react-native-async-storage/async-storage';
import { callFunction } from './cloudCall';

// Perenual plant database, via the `searchPlants` / `plantDetails` Cloud
// Functions: the API key stays on the server, which also caches results for
// all users and applies per-user daily limits (functions/lib/perenual.js).

// Small in-memory caches so re-searching the same text (backspace + retype)
// or re-opening a species already looked up this session skips the network.
const searchCache = new Map();
const detailsCache = new Map();

// Species details barely change, and every request counts against the
// user's daily limit, so they're also kept on disk across restarts.
const DETAILS_STORE_PREFIX = '@leafly:perenualDetails:';
const DETAILS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

async function readStoredDetails(id) {
  try {
    const raw = await AsyncStorage.getItem(DETAILS_STORE_PREFIX + id);
    const entry = raw ? JSON.parse(raw) : null;
    if (entry && Date.now() - entry.savedAt < DETAILS_MAX_AGE_MS) return entry.details;
  } catch {
    // unreadable — refetch
  }
  return null;
}

// Callables can't be cancelled, so a superseded search-as-you-type request
// is dropped when it returns instead (same AbortError the caller expects).
function throwIfAborted(signal) {
  if (signal?.aborted) {
    const err = new Error('Aborted');
    err.name = 'AbortError';
    throw err;
  }
}

export async function searchPlants(query, { signal } = {}) {
  const key = query.trim().toLowerCase();
  if (searchCache.has(key)) return searchCache.get(key);

  const { results } = await callFunction('searchPlants', { query: key });
  throwIfAborted(signal);
  // Array of { id, common_name, scientific_name, type }. Anything else is
  // treated as no results and not cached.
  if (!Array.isArray(results)) return [];
  const data = results.filter(row => row && row.id != null);
  searchCache.set(key, data);
  return data;
}

export async function getPlantDetails(id) {
  if (detailsCache.has(id)) return detailsCache.get(id);
  const stored = await readStoredDetails(id);
  if (stored) {
    detailsCache.set(id, stored);
    return stored;
  }

  const { details: json } = await callFunction('plantDetails', { id });
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error('Unexpected species details response');
  }
  detailsCache.set(id, json);
  AsyncStorage.setItem(
    DETAILS_STORE_PREFIX + id,
    JSON.stringify({ savedAt: Date.now(), details: json })
  ).catch(() => {});
  return json;
}
