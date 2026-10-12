// In-memory stand-in for the parts of `firebase/firestore` the app uses.
// Tests drive it through `__store` and `__setOffline` (offline = every call
// rejects, like a dead connection or a rules denial).

const store = new Map();
let offline = false;

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const fail = () => Promise.reject(Object.assign(new Error('unavailable'), { code: 'unavailable' }));

const snapOf = ref => ({
  exists: () => store.has(ref.path),
  data: () => clone(store.get(ref.path)),
});

const write = (ref, data, opts) => {
  const base = opts?.merge ? store.get(ref.path) ?? {} : {};
  store.set(ref.path, clone({ ...base, ...data }));
};

module.exports = {
  doc: (_db, ...segments) => ({ path: segments.join('/') }),
  getDoc: ref => (offline ? fail() : Promise.resolve(snapOf(ref))),
  setDoc: (ref, data, opts) => (offline ? fail() : Promise.resolve(write(ref, data, opts))),
  deleteDoc: ref => (offline ? fail() : Promise.resolve(store.delete(ref.path))),
  serverTimestamp: () => ({ __serverTimestamp: true }),
  runTransaction: async (_db, fn) => {
    if (offline) return fail();
    const tx = {
      get: async ref => snapOf(ref),
      set: (ref, data, opts) => (write(ref, data, opts), tx),
    };
    return fn(tx);
  },
  __store: store,
  __setOffline: v => {
    offline = v;
  },
  __reset: () => {
    store.clear();
    offline = false;
  },
};
