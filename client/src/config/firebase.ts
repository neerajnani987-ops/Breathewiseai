import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

/**
 * Firebase Configuration for BreatheWise AI
 * Credentials can be set via Vite environment variables.
 * Safe fallback configuration allows offline / standalone demo mode without runtime crashes.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDemoBreatheWiseKey2026Secure',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'breathewise-ai.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'breathewise-ai',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'breathewise-ai.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123456789012:web:abcdef123456',
};

// Initialize Firebase safely preventing duplicate instances
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const isLiveFirebaseConfigured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY);
