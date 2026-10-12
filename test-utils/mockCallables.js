// Route `httpsCallable(functions, name)(data)` to plain handlers in tests:
//   const calls = mockCallables({ searchPlants: data => ({ results: [] }) });
// A handler may throw `{ code: 'functions/resource-exhausted', message }`.
const { httpsCallable } = require('firebase/functions');

function mockCallables(handlers) {
  const calls = [];
  httpsCallable.mockImplementation((_functions, name) => async data => {
    calls.push({ name, data });
    if (!handlers[name]) throw Object.assign(new Error(`No handler for ${name}`), { code: 'functions/not-found' });
    return { data: await handlers[name](data) };
  });
  return calls;
}

module.exports = { mockCallables };
