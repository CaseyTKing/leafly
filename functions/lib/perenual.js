const { ClientError } = require('./errors');

// Perenual species search and details, called with the server-held key and
// cached in Firestore (`perenualCache/{key}`, server-only) for everyone:
// species data rarely changes, and the free tier allows ~100 requests a day
// for the whole app.

const BASE_URL = 'https://perenual.com/api/v2';
const SEARCH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const DETAILS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

async function fetchJson(fetchImpl, url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    if (res.status === 429) throw new ClientError('unavailable', 'The plant database is busy. Try again later.');
    if (!res.ok) throw new Error(`Perenual request failed: ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Read-through cache. Only successful, well-formed results are stored.
async function cached(db, key, maxAgeMs, load, now) {
  const ref = db.collection('perenualCache').doc(key);
  const snap = await ref.get();
  if (snap.exists) {
    const { savedAt, data } = snap.data();
    if (now - savedAt < maxAgeMs) return data;
  }
  const data = await load();
  await ref.set({ savedAt: now, data });
  return data;
}

/** Species search. Returns [{ id, common_name, scientific_name, type }]. */
async function searchSpecies({ db, apiKey, query, fetchImpl = fetch, now = Date.now() }) {
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (q.length < 2 || q.length > 60) {
    throw new ClientError('invalid-argument', 'Search for 2 to 60 characters.');
  }
  return cached(db, `search_${encodeURIComponent(q)}`, SEARCH_MAX_AGE_MS, async () => {
    const json = await fetchJson(fetchImpl, `${BASE_URL}/species-list?key=${apiKey}&q=${encodeURIComponent(q)}`);
    if (!Array.isArray(json?.data)) throw new Error('Unexpected species-list response');
    // Only what the app shows; the full rows are large.
    return json.data
      .filter(row => row && row.id != null)
      .map(row => ({
        id: row.id,
        common_name: row.common_name ?? null,
        scientific_name: row.scientific_name ?? null,
        type: row.type ?? null,
      }));
  }, now);
}

/** Full species details (normalised client-side, see static/buildPlant.js). */
async function speciesDetails({ db, apiKey, id, fetchImpl = fetch, now = Date.now() }) {
  if (!Number.isInteger(id) || id <= 0) throw new ClientError('invalid-argument', 'Unknown plant.');
  return cached(db, `details_${id}`, DETAILS_MAX_AGE_MS, async () => {
    const json = await fetchJson(fetchImpl, `${BASE_URL}/species/details/${id}?key=${apiKey}`);
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      throw new Error('Unexpected species details response');
    }
    return json;
  }, now);
}

module.exports = { searchSpecies, speciesDetails };
