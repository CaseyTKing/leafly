// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBACnXptA78QOfYGHKfEWfNRsUNNemzalU",
  authDomain: "leafly-473cf.firebaseapp.com",
  projectId: "leafly-473cf",
  storageBucket: "leafly-473cf.firebasestorage.app",
  messagingSenderId: "826184197557",
  appId: "1:826184197557:web:1186f1d5e25168094125fc",
  measurementId: "G-CJXM0J17YF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);