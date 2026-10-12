import { parseWateringDays } from './perenual';

// Turns a Perenual species-details response into the plant object the
// stores keep (shape documented in main_gist.md → "Data model").
export function buildPlant(details) {
  return {
    id: `plant-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    speciesId: details.id,
    name: details.common_name,
    type: details.type ?? null,
    location: null,
    wateringLabel: details.watering ?? null,
    wateringIntervalDays: parseWateringDays(details.watering_general_benchmark),
    sunlight: details.sunlight ?? null,
    // Unknown until the user taps Water — adding a plant isn't watering it.
    lastWateredAt: null,

    cycle: details.cycle ?? null,
    hardinessMin: details.hardiness?.min ?? null,
    hardinessMax: details.hardiness?.max ?? null,
    indoor: details.indoor ?? null,
    edibleFruit: details.edible_fruit ?? null,
    poisonousToHumans: details.poisonous_to_humans ?? null,
    poisonousToPets: details.poisonous_to_pets ?? null,
    careLevel: details.care_level ?? null,
    pruningMonths: details.pruning_month ?? null,
  };
}
