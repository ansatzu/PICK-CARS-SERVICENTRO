import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import config from "../../firebase-applet-config.json";

// Extract web configurations (ignoring admin specific fields)
const firebaseConfig = {
  apiKey: config.apiKey,
  authDomain: config.authDomain,
  projectId: config.projectId,
  storageBucket: config.storageBucket,
  messagingSenderId: config.messagingSenderId,
  appId: config.appId
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
// We pass the databaseId if specified in your configuration
const customDbOptions = config.firestoreDatabaseId ? { databaseId: config.firestoreDatabaseId } : {};
const db = getFirestore(app, config.firestoreDatabaseId);

export { db };
