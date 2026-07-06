import { initializeApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import { getAuth, GoogleAuthProvider, browserLocalPersistence, setPersistence } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const firebaseConfigIsValid = Object.values(firebaseConfig).every((value) => typeof value === "string" && value.trim().length > 0);

let app = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let firebaseInitError: string | null = null;

if (firebaseConfigIsValid) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    setPersistence(auth, browserLocalPersistence).catch((err) =>
      console.warn("Failed to set auth persistence:", err)
    );
  } catch (err) {
    firebaseInitError = err instanceof Error ? err.message : String(err);
    console.error("Firebase initialization failed:", err);
    auth = null;
    db = null;
  }
} else {
  const missingKeys = Object.entries(firebaseConfig)
    .filter(([, value]) => !(typeof value === "string" && value.trim().length > 0))
    .map(([key]) => key)
    .join(", ");

  firebaseInitError = `Missing Firebase environment variables: ${missingKeys}`;
  console.warn(firebaseInitError);
}

export const firebaseReady = firebaseConfigIsValid && auth !== null && db !== null;
export const firebaseConfigError = firebaseInitError;
export { auth, db };

export const googleProvider = new GoogleAuthProvider();
// Force Google to always show the email selection screen, even if previously logged in
googleProvider.setCustomParameters({
  prompt: 'select_account',
});
