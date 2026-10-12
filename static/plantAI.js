import { GoogleGenerativeAI } from '@google/generative-ai';

// Thin wrapper around Google Gemini for Willow, the Dashboard's plant assistant.
//
// Needs a key in .env as EXPO_PUBLIC_GEMINI_API_KEY (the EXPO_PUBLIC_ prefix
// is what makes it readable from client code — same pattern as
// EXPO_PUBLIC_PERENUAL_API_KEY in static/perenual.js). Get one free at
// https://aistudio.google.com/app/apikey. Restart Expo after adding it.
//
// No key? `aiConfigured` is false and the modal shows a setup notice instead
// of the composer — nothing throws.

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

// Verified working via the v1beta generateContent endpoint this SDK uses
// (checked 2026-09-05 — gemini-2.0-flash and 2.5-flash are now retired).
// Newer flash models exist (gemini-3.7-flash, gemini-3.8-flash) — bump this
// if you want the latest.
const MODEL = 'gemini-3.6-flash';

const REQUEST_TIMEOUT_MS = 20000;

export const aiConfigured = Boolean(API_KEY);

if (!API_KEY) {
  console.warn(
    'Gemini API key is missing — set EXPO_PUBLIC_GEMINI_API_KEY in your .env to enable Willow, the plant assistant'
  );
}

const SYSTEM_INSTRUCTION = [
  'You are Willow, the plant-care assistant built into the Leafly app — a warm,',
  'knowledgeable houseplant and garden expert. If asked your name, you are Willow.',
  '',
  'Only help with plant-related topics: watering, light, humidity, soil and',
  'potting mix, fertiliser, repotting, propagation, pests and disease, pruning,',
  'plant identification, toxicity to people and pets, and choosing plants for a',
  'space or climate.',
  '',
  'If asked about anything unrelated to plants, briefly say it is outside what',
  'you can help with and offer to answer a plant question instead.',
  '',
  'Keep replies short and practical — a couple of tight paragraphs or a short',
  'list. Give concrete numbers (days between watering, light levels) where you',
  'can. Do not add long safety disclaimers. Never invent sensor readings; if you',
  'need data you do not have, ask the user to check the plant in the app.',
  '',
  'Write in plain conversational text. Do not use markdown — no **bold**, no',
  'headings, no bullet characters like * or -. If you list steps, use short',
  'sentences or number them "1." "2." on their own lines.',
].join('\n');

let cachedModel = null;

function getModel() {
  if (!API_KEY) return null;
  if (!cachedModel) {
    const genAI = new GoogleGenerativeAI(API_KEY);
    cachedModel = genAI.getGenerativeModel({
      model: MODEL,
      systemInstruction: SYSTEM_INSTRUCTION,
      // gemini-3.x flash "thinks" before answering and those tokens count
      // against maxOutputTokens (~500–900 tokens of thinking is typical), so
      // this ceiling has to sit well above the visible reply length or answers
      // get cut off mid-sentence. The system prompt keeps replies short.
      generationConfig: { temperature: 0.7, maxOutputTokens: 3000 },
    });
  }
  return cachedModel;
}

// A one-line note about the user's collection so answers can be specific
// ("your Snake Plant likes to dry out fully") without the user re-stating it.
function plantContext(plants) {
  if (!plants?.length) return 'The user has no plants saved in Leafly yet.';
  const names = plants
    .map(p => p.name)
    .filter(Boolean)
    .slice(0, 40)
    .join(', ');
  return `Plants the user is tracking in Leafly: ${names}.`;
}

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
 * @param {{role: 'user' | 'model', text: string}[]} turns  full conversation, oldest first
 * @param {object[]} [plants]  the user's plant list, for context
 * @returns {Promise<string>} the assistant's reply
 * @throws {Error} with message 'NO_KEY' when unconfigured, or a network/API error
 */
export async function askPlantAI(turns, plants = []) {
  const model = getModel();
  if (!model) throw new Error('NO_KEY');

  const contents = [
    { role: 'user', parts: [{ text: `Context: ${plantContext(plants)}` }] },
    { role: 'model', parts: [{ text: 'Got it — ready to help with those plants.' }] },
    ...historyForModel(turns).map(t => ({ role: t.role, parts: [{ text: t.text }] })),
  ];

  const result = await model.generateContent(
    { contents },
    { timeout: REQUEST_TIMEOUT_MS }
  );
  const text = result?.response?.text?.();
  if (!text) throw new Error('The assistant returned an empty reply.');
  return text.trim();
}
