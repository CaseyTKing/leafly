import { parseWateringDays } from './perenual';

// Turns a Perenual species-details response into the plant object the
// stores keep (shape documented in main_gist.md → "Data model").
//
// Perenual's payloads aren't reliable: on the free tier many fields hold an
// "Upgrade Plans To Premium…" string instead of real data, lists sometimes
// arrive as strings, and fields can be missing. Everything is normalised
// here so the screens can trust the types, and nothing is `undefined`
// (Firestore rejects undefined values, which would break syncing).

const isPlaceholder = v => /upgrade plans/i.test(v);
const str = v => (typeof v === 'string' && v.trim() && !isPlaceholder(v) ? v.trim() : null);
const strList = v => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const bool = v => (typeof v === 'boolean' ? v : typeof v === 'number' ? v !== 0 : null);
const zone = v => (typeof v === 'number' ? String(v) : str(v));

/**
 * @param details Perenual `/species/details/{id}` response
 * @param item    the search-result row that was tapped (fallback for name/id)
 */
export function buildPlant(details, item = {}) {
  return {
    id: `plant-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    speciesId: details.id ?? item.id ?? null,
    name: str(details.common_name) ?? str(item.common_name) ?? 'Unknown plant',
    type: str(details.type) ?? str(item.type),
    location: null,
    wateringLabel: str(details.watering),
    wateringIntervalDays: parseWateringDays(details.watering_general_benchmark),
    sunlight: strList(details.sunlight),
    // Unknown until the user taps Water — adding a plant isn't watering it.
    lastWateredAt: null,

    cycle: str(details.cycle),
    hardinessMin: zone(details.hardiness?.min),
    hardinessMax: zone(details.hardiness?.max),
    indoor: bool(details.indoor),
    edibleFruit: bool(details.edible_fruit),
    poisonousToHumans: bool(details.poisonous_to_humans),
    poisonousToPets: bool(details.poisonous_to_pets),
    careLevel: str(details.care_level),
    pruningMonths: strList(details.pruning_month),
  };
}
