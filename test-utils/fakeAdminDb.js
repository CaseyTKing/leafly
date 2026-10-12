// Minimal stand-in for firebase-admin's Firestore, for the Cloud Functions
// unit tests (functions/lib/*). Docs live in `store`, keyed "collection/id".
function fakeAdminDb() {
  const store = new Map();
  const clone = v => JSON.parse(JSON.stringify(v));
  const snapOf = path => ({ exists: store.has(path), data: () => clone(store.get(path)) });
  const write = (path, data, opts) =>
    store.set(path, clone({ ...(opts?.merge ? store.get(path) ?? {} : {}), ...data }));
  const ref = path => ({
    path,
    get: async () => snapOf(path),
    set: async (data, opts) => write(path, data, opts),
  });
  return {
    store,
    collection: name => ({ doc: id => ref(`${name}/${id}`) }),
    runTransaction: async fn =>
      fn({ get: async r => snapOf(r.path), set: (r, data, opts) => write(r.path, data, opts) }),
  };
}

module.exports = { fakeAdminDb };
