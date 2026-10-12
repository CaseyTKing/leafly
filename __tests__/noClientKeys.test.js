// C1: the Gemini and Perenual keys must never be readable by app code —
// Expo inlines any EXPO_PUBLIC_* variable the app references into the
// shipped bundle. Both APIs are called through Cloud Functions instead.
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..');
const APP_DIRS = ['screens', 'static'];
const APP_FILES = ['App.js', 'index.js'];

function appSources() {
  const files = APP_FILES.map(f => path.join(ROOT, f));
  APP_DIRS.forEach(dir =>
    fs.readdirSync(path.join(ROOT, dir))
      .filter(f => f.endsWith('.js'))
      .forEach(f => files.push(path.join(ROOT, dir, f)))
  );
  return files.map(f => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]);
}

it.each(['EXPO_PUBLIC_GEMINI_API_KEY', 'EXPO_PUBLIC_PERENUAL_API_KEY'])('no app code reads %s', name => {
  const offenders = appSources().filter(([, src]) => src.includes(name)).map(([f]) => f);
  expect(offenders).toEqual([]);
});

it('the app does not call the Perenual or Gemini APIs directly', () => {
  const offenders = appSources()
    .filter(([, src]) => /perenual\.com|@google\/generative-ai/.test(src))
    .map(([f]) => f);
  expect(offenders).toEqual([]);
});
