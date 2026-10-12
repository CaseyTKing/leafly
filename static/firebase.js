import { initializeApp } from "firebase/app";
import { isSupported } from "firebase/analytics";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyBACnXptA78QOfYGHKfEWfNRsUNNemzalU",
  authDomain: "leafly-473cf.firebaseapp.com",
  projectId: "leafly-473cf",
  storageBucket: "leafly-473cf.firebasestorage.app",
  messagingSenderId: "826184197557",
  appId: "1:826184197557:web:1186f1d5e25168094125fc",
  measurementId: "G-CJXM0J17YF"
};

const app = initializeApp(firebaseConfig);

// Analytics is web-only — skip it silently in React Native
isSupported().then((supported) => {
  if (supported) {
    import("firebase/analytics").then(({ getAnalytics }) => getAnalytics(app));
  }
});

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

export const db = getFirestore(app);

// Cloud Functions (functions/index.js) — the only route to Gemini and
// Perenual, so their API keys never ship in the app. Must match the
// functions' region.
export const functions = getFunctions(app, "europe-west2");
