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
  const data = json.data; // array of { id, common_name, scientific_name, ... }
  searchCache.set(key, data);
  return data;
}

export async function getPlantDetails(id) {
  if (detailsCache.has(id)) return detailsCache.get(id);

  const json = await fetchJson(`${BASE_URL}/species/details/${id}?key=${API_KEY}`);
  detailsCache.set(id, json);
  return json;
}

export function parseWateringDays(benchmark) {
  if (!benchmark?.value) return null;
  const nums = String(benchmark.value).match(/\d+/g)?.map(Number);
  if (!nums?.length) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}
