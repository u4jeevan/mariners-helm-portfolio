// =================================================================
// !! IMPORTANT: FIX FOR FIREBASE CONNECTION ERROR !!
// =================================================================
// The "Could not reach Cloud Firestore backend" timeout error you are
// experiencing is almost always due to one of two issues:
//
// 1. The `firebaseConfig` values below are incorrect.
// 2. You have not created a Firestore database in your project yet.
//
// TO FIX THIS:
//
// 1. Go to your Firebase project console: https://console.firebase.google.com/
// 2. In your project's dashboard, click the "</>" icon (Web) to view your app's settings.
// 3. Find the `firebaseConfig` object and carefully copy all the values into the object below.
// 4. In the Firebase console menu on the left, go to "Build" -> "Firestore Database".
// 5. Click "Create database". If you already have one, ensure it's in the correct location.
// 6. Start in "test mode" for now. You can secure your rules later.
// 7. Ensure you have enabled "Google" as a sign-in provider under "Authentication" -> "Sign-in method".
//
// After following these steps, the connection error should be resolved.
// =================================================================

// Fix: Switched to Firebase v8 compat imports to resolve errors with v9 modular functions not being found.
// Fix: Use Firebase v9 compatibility libraries for v8 syntax support.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';

// IMPORTANT: Firebase project configuration with environment variables and defaults.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCx-qKdSQ7keyJn6LCFaoVcuWtcppGIrTc",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "jeevan-s-portfolio-ef0be.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "jeevan-s-portfolio-ef0be",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "jeevan-s-portfolio-ef0be.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "657349737077",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:657349737077:web:db23d1e207456bfbb4163c",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-PTYV3PWGL8"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
} else {
  firebase.app(); // if already initialized, use that one
}

// Initialize Firebase services
const auth = firebase.auth();
const firestore = firebase.firestore();
const storage = firebase.storage();
const googleProvider = new firebase.auth.GoogleAuthProvider();

// Export services for use in other parts of the app
export { auth, firestore, storage, googleProvider };