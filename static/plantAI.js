import { callFunction } from './cloudCall';

// Client for Willow, the Dashboard's plant assistant. The model, prompt and
// Gemini key live in the `askWillow` Cloud Function (functions/lib/willow.js)
// so the key never ships in the app; this file only trims the conversation
// and sends it.

const REQUEST_TIMEOUT_MS = 30000;

// How much of the conversation goes with each question. The whole chat used
// to be resent every turn, so cost grew with every message.
const MAX_HISTORY_TURNS = 10;

// The turns to send: no local error bubbles (they're our own "couldn't reach
// Willow" text, not the model's), consecutive same-role turns merged (Gemini
// wants user/model to alternate), the last MAX_HISTORY_TURNS only, starting
// on a user turn.
export function historyForModel(turns) {
  const merged = [];
  turns
    .filter(t => !t.isError && t.text)
    .forEach(t => {
      const last = merged[merged.length - 1];
      if (last && last.role === t.role) last.text = `${last.text}\n\n${t.text}`;
      else merged.push({ role: t.role, text: t.text });
    });
  const recent = merged.slice(-MAX_HISTORY_TURNS);
  while (recent.length && recent[0].role !== 'user') recent.shift();
  return recent;
}

/**
 * Ask the assistant a question.
 * @param {{role: 'user' | 'model', text: string, isError?: boolean}[]} turns  full conversation, oldest first
 * @param {object[]} [plants]  the user's plant list, for context
 * @returns {Promise<string>} the assistant's reply
 * @throws {Error} with `code` from the Cloud Function (see static/cloudCall.js)
 */
export async function askPlantAI(turns, plants = []) {
  const plantNames = plants.map(p => p.name).filter(Boolean).slice(0, 40);
  const { reply } = await callFunction(
    'askWillow',
    { turns: historyForModel(turns), plantNames },
    { timeout: REQUEST_TIMEOUT_MS }
  );
  if (!reply) throw new Error('The assistant returned an empty reply.');
  return reply;
}
