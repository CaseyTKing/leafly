// Placeholder sensor telemetry.
//
// No moisture-sensor hardware is wired up yet, so there are no real readings.
// Until there are, we fake one sensor per plant and derive its battery /
// signal / moisture deterministically from the plant id — the numbers stay
// put across renders and only shift when the plant list changes.

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const SIGNALS = ['Excellent', 'Good', 'Fair', 'Weak'];

export function getSensors(plants) {
  return plants.map((plant, i) => {
    const id = plant.id || `plant-${i}`;
    const seed = hashString(id);
    // Separate seed (not derived from `seed`) so moisture doesn't just
    // track battery 1:1 across plants.
    const moistureSeed = hashString(`moisture-${id}`);
    return {
      id: `sensor-${plant.id ?? i}`,
      plantId: plant.id,
      name: plant.name,
      type: plant.type,
      battery: 6 + (seed % 94), // 6–99 %
      charging: seed % 9 === 0,
      signal: SIGNALS[seed % SIGNALS.length],
      moisture: 4 + (moistureSeed % 96), // 4–99 %
    };
  });
}

// 'critical' <= 15 %, 'low' <= 35 %, otherwise 'ok'
export function batteryLevel(pct) {
  if (pct <= 15) return 'critical';
  if (pct <= 35) return 'low';
  return 'ok';
}

// 'dry' <= 30 %, 'moist' <= 70 %, otherwise 'wet' — mirrors the
// Dry / Moist / Wet option on the Measurements settings screen.
export function moistureLevel(pct) {
  if (pct <= 30) return 'dry';
  if (pct <= 70) return 'moist';
  return 'wet';
}

const MOISTURE_BAND_LABELS = { dry: 'Dry', moist: 'Moist', wet: 'Wet' };

// Respects the user's `moistureFormat` setting ('percent' | 'band').
export function formatMoisture(pct, format) {
  return format === 'band' ? MOISTURE_BAND_LABELS[moistureLevel(pct)] : `${pct}%`;
}
