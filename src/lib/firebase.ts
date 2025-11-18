import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported as analyticsIsSupported } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBx5XDB3qVFIQRGuLFDJCgzzrQx8DlUf-U",
  authDomain: "my-health-1d1e0.firebaseapp.com",
  projectId: "my-health-1d1e0",
  storageBucket: "my-health-1d1e0.firebasestorage.app",
  messagingSenderId: "300241306868",
  appId: "1:300241306868:web:1360e3add635fc07454aa1",
  measurementId: "G-D8NY6FZL9T",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize analytics only when supported (browser) to avoid SSR/dev errors
export const analyticsPromise = analyticsIsSupported().then((supported) => {
  if (supported) {
    return getAnalytics(app);
  }
  return null;
});


