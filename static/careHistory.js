// Deterministic demo care-history for the Details screen's chart.
//
// There's no moisture-sensor hardware and no stored watering log yet, so —
// exactly like static/sensors.js — we synthesise a plausible, stable 14-day
// series from the plant's id and watering interval. The same id + interval
// always produces the same chart; it only moves when the plant changes.

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 14;

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const average = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/**
 * Build a 14-day care history for a plant.
 * Returns { points: [{ date, moisture, watered }], wateredCount,
 *           avgIntervalDays, recommendedIntervalDays, moistureTrend }.
 * `moistureTrend` is 'wetter' | 'drier' | 'steady'.
 */
export function getCareHistory(plant, now = new Date()) {
  const id = plant?.id ?? 'plant';
  const interval = clamp(plant?.wateringIntervalDays || 7, 1, WINDOW_DAYS);
  const seed = hashString(id);
  const phase = seed % interval;
  const decayPerDay = 68 / interval; // ~full dry-down across one interval

  const points = [];
  const waterDays = [];
  // Pretend the last pre-window watering landed `phase` days before day 0,
  // so the series starts mid-decay rather than bone dry.
  let lastWater = -1 - phase;

  for (let d = 0; d < WINDOW_DAYS; d += 1) {
    const watered = d > 0 && (d - phase) % interval === 0;
    if (watered) {
      lastWater = d;
      waterDays.push(d);
    }

    const sinceWater = d - lastWater;
    const wobble = (hashString(`${id}:${d}`) % 13) - 6; // -6..+6, deterministic
    const moisture = watered
      ? 90 + (wobble % 5)
      : 90 - sinceWater * decayPerDay + wobble;

    points.push({
      date: new Date(now.getTime() - (WINDOW_DAYS - 1 - d) * DAY_MS).toISOString(),
      moisture: Math.round(clamp(moisture, 5, 99)),
      watered,
    });
  }

  const gaps = waterDays.slice(1).map((d, i) => d - waterDays[i]);
  const avgIntervalDays = gaps.length
    ? +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)
    : interval;

  const head = average(points.slice(0, 3).map(p => p.moisture));
  const tail = average(points.slice(-3).map(p => p.moisture));
  const moistureTrend =
    tail - head > 7 ? 'wetter' : head - tail > 7 ? 'drier' : 'steady';

  return {
    points,
    wateredCount: waterDays.length,
    avgIntervalDays,
    recommendedIntervalDays: plant?.wateringIntervalDays || null,
    moistureTrend,
  };
}

const TREND_CLAUSE = {
  wetter: 'and soil moisture is trending up',
  drier: 'and soil moisture is trending down',
  steady: 'and soil moisture is holding steady',
};

/** One-line plain-English read on the history above. */
export function careTrendSummary(history) {
  const { avgIntervalDays, recommendedIntervalDays: rec, moistureTrend, wateredCount } =
    history;

  let cadence;
  if (!rec || wateredCount < 2) {
    cadence = "Not enough waterings this fortnight to call a pattern";
  } else {
    const diff = avgIntervalDays - rec;
    if (Math.abs(diff) <= 0.7) {
      cadence = `You're watering close to schedule — about every ${avgIntervalDays} days`;
    } else if (diff < 0) {
      cadence = `You're watering a little often — every ${avgIntervalDays} days vs every ${rec} suggested`;
    } else {
      cadence = `You're spacing waterings out — every ${avgIntervalDays} days vs every ${rec} suggested`;
    }
  }

  return `${cadence} ${TREND_CLAUSE[moistureTrend]}.`;
}
