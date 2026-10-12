// Small deterministic string hash (Java-style). Used to derive stable
// placeholder numbers from a plant id (sensors.js, careHistory.js), so the
// demo data doesn't jump around between renders.
export function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
