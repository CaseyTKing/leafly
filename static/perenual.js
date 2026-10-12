import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY = process.env.EXPO_PUBLIC_PERENUAL_API_KEY;
const BASE_URL = 'https://perenual.com/api/v2';
const REQUEST_TIMEOUT_MS = 8000;

if (!API_KEY) {
  console.warn('Perenual API key is missing — check your .env file');
}

// Small in-memory caches so re-searching the same text (backspace + retype)
// or re-opening a species already looked up this session skips the network.
const searchCache = new Map();
const detailsCache = new Map();

// Species details barely change, and every request spends the app's single
// shared Perenual quota, so they're also kept on disk across restarts.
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

// Fails fast instead of hanging forever, and lets a caller (e.g. a
// superseded search-as-you-type request) cancel via its own `signal`.
async function fetchJson(url, { signal } = {}) {
  const controller = new AbortController();
  const onTimeout = () => controller.abort();
  const onCallerAbort = () => controller.abort();
  const timer = setTimeout(onTimeout, REQUEST_TIMEOUT_MS);
  signal?.addEventListener('abort', onCallerAbort);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }
}

export async function searchPlants(query, { signal } = {}) {
  const key = query.trim().toLowerCase();
  if (searchCache.has(key)) return searchCache.get(key);

  const json = await fetchJson(
    `${BASE_URL}/species-list?key=${API_KEY}&q=${encodeURIComponent(query)}`,
    { signal }
  );
  // Array of { id, common_name, scientific_name, ... }. Anything else (an
  // error body, a quota message) is treated as no results and not cached.
  if (!Array.isArray(json?.data)) return [];
  const data = json.data.filter(row => row && row.id != null);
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

  const json = await fetchJson(`${BASE_URL}/species/details/${id}?key=${API_KEY}`);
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

// Perenual's `watering_general_benchmark` is `{ value: "7-10", unit: "days" }`
// (value may be a single number or a range, unit may be days/weeks/months).
// Returns the average of the range in days, or null if it can't be read —
// an unknown unit gives null rather than a guess, so the plant shows "set a
// schedule" instead of a wrong interval.
const UNIT_DAYS = { day: 1, days: 1, week: 7, weeks: 7, month: 30, months: 30 };

export function parseWateringDays(benchmark) {
  const nums = String(benchmark?.value ?? '').match(/\d+(\.\d+)?/g)?.map(Number);
  if (!nums?.length) return null;
  const unit = String(benchmark.unit ?? 'days').toLowerCase().trim();
  const multiplier = UNIT_DAYS[unit];
  if (!multiplier) return null;
  const average = nums.reduce((a, b) => a + b, 0) / nums.length;
  return Math.max(1, Math.round(average * multiplier));
}
