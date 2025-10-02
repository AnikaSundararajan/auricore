// Import the functions you need from the SDKs
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, type Analytics } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';

// Firebase configuration object with type annotation
const firebaseConfig: {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
} = {
  apiKey: "AIzaSyAg2HQUOSEZkBs4h3F7XbF58fyFyJoLV5o",
  authDomain: "auricore-37ebb.firebaseapp.com",
  projectId: "auricore-37ebb",
  storageBucket: "auricore-37ebb.firebasestorage.app",
  messagingSenderId: "994374458097",
  appId: "1:994374458097:web:f174ec5391059b3de76750",
  measurementId: "G-V92JC3J4EL"
};

// Initialize Firebase App
const app: FirebaseApp = initializeApp(firebaseConfig);

// Initialize Analytics (guarded to avoid issues in non-browser environments like SSR)
let analytics: Analytics | undefined;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}

// Initialize Firebase Auth and Google Auth Provider
export const auth: Auth = getAuth(app);
export const googleProvider: GoogleAuthProvider = new GoogleAuthProvider();

export default app;
