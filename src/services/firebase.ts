import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyCDzGD6kRaLCs3Wgja7g5OQZhUL6ZOv7lA',
  authDomain: 'nugo-8de47.firebaseapp.com',
  projectId: 'nugo-8de47',
  storageBucket: 'nugo-8de47.firebasestorage.app',
  messagingSenderId: '877031116237',
  appId: '1:877031116237:web:112d96dfe378b94a05c884',
  measurementId: 'G-EWWK58EXQD',
};

export const isFirebaseConfigured = true;

export function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}

export function getFirebaseStorage(): FirebaseStorage {
  return getStorage(getFirebaseApp());
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}
