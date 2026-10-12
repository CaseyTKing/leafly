const { ClientError } = require('./errors');

// Willow, the plant assistant, on Google Gemini. The model, prompt and key
// live here on the server; the app only sends the conversation.

// Verified working via the v1beta generateContent endpoint (checked
// 2026-09-05). Newer flash models exist — bump this to move up.
const MODEL = 'gemini-3.6-flash';
const REQUEST_TIMEOUT_MS = 20000;
const MAX_TURNS = 10;
const MAX_TURN_CHARS = 2000;
const MAX_PLANT_NAMES = 40;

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

/**
 * Validate what the app sent and build Gemini `contents`. Defensive about
 * shape and size, since anyone with a signed-in account can call this.
 */
function buildContents(turns, plantNames) {
  if (!Array.isArray(turns) || turns.length === 0) {
    throw new ClientError('invalid-argument', 'Ask Willow a question.');
  }
  const clean = turns
    .slice(-MAX_TURNS)
    .filter(t => t && (t.role === 'user' || t.role === 'model') && typeof t.text === 'string' && t.text.trim())
    .map(t => ({ role: t.role, text: t.text.slice(0, MAX_TURN_CHARS) }));
  while (clean.length && clean[0].role !== 'user') clean.shift();
  if (!clean.length || clean[clean.length - 1].role !== 'user') {
    throw new ClientError('invalid-argument', 'Ask Willow a question.');
  }

  const names = (Array.isArray(plantNames) ? plantNames : [])
    .filter(n => typeof n === 'string' && n.trim())
    .slice(0, MAX_PLANT_NAMES)
    .map(n => n.slice(0, 80));
  const context = names.length
    ? `Plants the user is tracking in Leafly: ${names.join(', ')}.`
    : 'The user has no plants saved in Leafly yet.';

  return [
    { role: 'user', parts: [{ text: `Context: ${context}` }] },
    { role: 'model', parts: [{ text: 'Got it — ready to help with those plants.' }] },
    ...clean.map(t => ({ role: t.role, parts: [{ text: t.text }] })),
  ];
}

async function askWillow({ apiKey, turns, plantNames, GoogleGenerativeAI }) {
  const contents = buildContents(turns, plantNames);
  const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: MODEL,
    systemInstruction: SYSTEM_INSTRUCTION,
    // gemini-3.x flash "thinks" before answering and those tokens count
    // against maxOutputTokens, so this sits well above the visible reply
    // length; the prompt keeps replies short.
    generationConfig: { temperature: 0.7, maxOutputTokens: 3000 },
  });
  const result = await model.generateContent({ contents }, { timeout: REQUEST_TIMEOUT_MS });
  const text = result?.response?.text?.();
  if (!text) throw new Error('Gemini returned an empty reply');
  return text.trim();
}

module.exports = { askWillow, buildContents, MODEL };
