const { ClientError } = require('./errors');

// Per-user daily limits, so one account (or a leaked token) can't run up the
// Gemini bill or spend the shared Perenual quota for everyone. Counted per
// UTC day in `usage/{uid}_{YYYY-MM-DD}` (server-only: the Firestore rules
// deny clients everything outside `users/{uid}`).
const DAILY_LIMITS = {
  willow: 40,
  plantSearch: 80,
  plantDetails: 40,
};

const MESSAGES = {
  willow: "You've asked Willow a lot today. Try again tomorrow.",
  plantSearch: "You've reached today's plant-search limit. Try again tomorrow.",
  plantDetails: "You've added a lot of plants today. Try again tomorrow.",
};

/** Count one use of `kind` for `uid`, or throw resource-exhausted. */
async function consumeQuota(db, uid, kind, now = new Date()) {
  const limit = DAILY_LIMITS[kind];
  if (!limit) throw new Error(`Unknown quota kind: ${kind}`);
  const day = now.toISOString().slice(0, 10);
  const ref = db.collection('usage').doc(`${uid}_${day}`);

  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const used = (snap.exists && snap.data()[kind]) || 0;
    if (used >= limit) throw new ClientError('resource-exhausted', MESSAGES[kind]);
    tx.set(ref, { uid, day, [kind]: used + 1 }, { merge: true });
  });
}

module.exports = { consumeQuota, DAILY_LIMITS };
