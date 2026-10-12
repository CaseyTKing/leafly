// Which watering reminders to schedule, and when. Pure — no notification
// APIs here (static/notifications.js does the scheduling), so the timing
// rules are unit-tested.
//
// The plan is rebuilt from scratch whenever plants or settings change and
// replaces everything Leafly had scheduled, so watering, removing a plant,
// or changing a setting can never leave a stale or duplicate reminder.
//
// Settings used: wateringReminders (on/off), notificationStyle ('perPlant' |
// 'digest'), quietHours (no reminders 10pm–8am).

// iOS keeps at most 64 pending local notifications per app; stay under it.
export const MAX_REMINDERS = 60;
// When overdue reminders and the daily digest go out.
export const REMINDER_HOUR = 9;
export const QUIET_START_HOUR = 22;
export const QUIET_END_HOUR = 8;
// How far ahead the digest is planned (rebuilt every time the app opens).
const DIGEST_DAYS = 7;

const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const atHour = (day, hour) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());

function dueDate(plant) {
  if (!plant.wateringIntervalDays || !plant.lastWateredAt) return null;
  const last = new Date(plant.lastWateredAt);
  if (Number.isNaN(last.getTime())) return null;
  return addDays(last, plant.wateringIntervalDays);
}

// Next REMINDER_HOUR that's still ahead of `now`.
function nextReminderTime(now) {
  const today = atHour(now, REMINDER_HOUR);
  return today > now ? today : atHour(addDays(startOfDay(now), 1), REMINDER_HOUR);
}

// Push a time out of 10pm–8am to 8am.
function outsideQuietHours(date) {
  const h = date.getHours();
  if (h >= QUIET_START_HOUR) return atHour(addDays(startOfDay(date), 1), QUIET_END_HOUR);
  if (h < QUIET_END_HOUR) return atHour(date, QUIET_END_HOUR);
  return date;
}

function listNames(names) {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

function perPlantPlan(plants, settings, now) {
  return plants.flatMap(plant => {
    const due = dueDate(plant);
    if (!due) return [];
    let date = due > now ? due : nextReminderTime(now);
    if (settings.quietHours) date = outsideQuietHours(date);
    const name = plant.name || 'A plant';
    return [
      {
        id: `water-${plant.id}`,
        date,
        title: `Time to water ${name}`,
        body: due > now ? `${name} is due for water.` : `${name} is overdue for water.`,
        data: { plantId: plant.id },
      },
    ];
  });
}

function digestPlan(plants, now) {
  const dues = plants
    .map(plant => ({ plant, due: dueDate(plant) }))
    .filter(e => e.due);
  const plan = [];
  for (let i = 0; i < DIGEST_DAYS; i += 1) {
    const day = addDays(startOfDay(now), i);
    const date = atHour(day, REMINDER_HOUR);
    if (date <= now) continue;
    const endOfDay = addDays(day, 1);
    // Due by the end of that day. A plant stays in later digests until it's
    // watered (watering reschedules everything).
    const names = dues.filter(e => e.due < endOfDay).map(e => e.plant.name || 'A plant');
    if (!names.length) continue;
    const count = names.length;
    plan.push({
      id: `digest-${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`,
      date,
      title: count === 1 ? '1 plant needs water today' : `${count} plants need water today`,
      body: `${listNames(names)}.`,
      data: { digest: true },
    });
  }
  return plan;
}

/**
 * @returns {{ id, date: Date, title, body, data }[]} soonest first, at most
 *   MAX_REMINDERS. Empty when reminders are off.
 */
export function planReminders(plants, settings, now = new Date()) {
  if (!settings?.wateringReminders) return [];
  const plan =
    settings.notificationStyle === 'digest'
      ? digestPlan(plants, now)
      : perPlantPlan(plants, settings, now);
  return plan.sort((a, b) => a.date - b.date).slice(0, MAX_REMINDERS);
}
