// Leafly Cloud Functions: the app's only route to Gemini (Willow) and
// Perenual (plant search/details). The API keys live in Secret Manager
// (GEMINI_KEY, PERENUAL_KEY) and never ship in the app — see AUDIT.md C1.
//
// Every function requires a signed-in user and counts against a per-user
// daily quota (lib/quota.js).
//
// Set the secrets once:   firebase functions:secrets:set GEMINI_KEY
//                         firebase functions:secrets:set PERENUAL_KEY
// Deploy:                 firebase deploy --only functions

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const { defineSecret } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const { ClientError } = require('./lib/errors');
const { consumeQuota } = require('./lib/quota');
const { searchSpecies, speciesDetails } = require('./lib/perenual');
const { askWillow } = require('./lib/willow');

initializeApp();
const db = getFirestore();

// London region (most users are UK). The app must call the same region —
// see static/firebase.js. maxInstances caps cost if something goes wrong.
setGlobalOptions({ region: 'europe-west2', maxInstances: 5 });

const GEMINI_KEY = defineSecret('GEMINI_KEY');
const PERENUAL_KEY = defineSecret('PERENUAL_KEY');

// Signed-in users only; ClientErrors go back to the app as-is, anything else
// is logged and reported as a generic internal error.
function handler(fn) {
  return async request => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to use this.');
    try {
      return await fn(request.auth.uid, request.data ?? {});
    } catch (err) {
      if (err instanceof ClientError) throw new HttpsError(err.code, err.message);
      logger.error(err);
      throw new HttpsError('internal', 'Something went wrong. Please try again.');
    }
  };
}

exports.askWillow = onCall(
  { secrets: [GEMINI_KEY], timeoutSeconds: 30 },
  handler(async (uid, data) => {
    await consumeQuota(db, uid, 'willow');
    const reply = await askWillow({
      apiKey: GEMINI_KEY.value(),
      turns: data.turns,
      plantNames: data.plantNames,
      GoogleGenerativeAI,
    });
    return { reply };
  })
);

exports.searchPlants = onCall(
  { secrets: [PERENUAL_KEY] },
  handler(async (uid, data) => {
    await consumeQuota(db, uid, 'plantSearch');
    return { results: await searchSpecies({ db, apiKey: PERENUAL_KEY.value(), query: data.query }) };
  })
);

exports.plantDetails = onCall(
  { secrets: [PERENUAL_KEY] },
  handler(async (uid, data) => {
    await consumeQuota(db, uid, 'plantDetails');
    return { details: await speciesDetails({ db, apiKey: PERENUAL_KEY.value(), id: data.id }) };
  })
);
