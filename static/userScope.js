// Per-user AsyncStorage key names, shared by the stores (which read/write
// them) and the delete-account flow (which clears them). Keep the format in
// one place so it can't drift.
//
// No uid (signed out / "Developer: Skip") falls back to a shared `anon`
// bucket.

export const plantsKey = uid => `@leafly:plants:${uid || 'anon'}`;
export const settingsKey = uid => `@leafly:settings:${uid || 'anon'}`;

// Pre-namespacing global keys, migrated into the first per-user scope that
// loads and then deleted. See the stores' hydrate effects.
export const LEGACY_PLANTS_KEY = '@leafly:plants';
export const LEGACY_SETTINGS_KEY = '@leafly:settings';

// Every AsyncStorage key that belongs to one user — cleared on account
// deletion.
export const userScopeKeys = uid => [plantsKey(uid), settingsKey(uid)];
