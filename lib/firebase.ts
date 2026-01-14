import { initializeApp, getApps } from 'firebase/app';
import { getDatabase } from 'firebase/database';

type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

const firebaseConfig: FirebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

function isConfigReady() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.appId &&
      firebaseConfig.projectId &&
      firebaseConfig.databaseURL
  );
}

let dbCache: ReturnType<typeof getDatabase> | null = null;

export function getFirebaseDb() {
  if (!isConfigReady()) return null;
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  if (!dbCache) dbCache = getDatabase(app);
  return dbCache;
}

export const FIREBASE_IOT_PATH = process.env.EXPO_PUBLIC_FIREBASE_IOT_PATH || 'monitoring';
