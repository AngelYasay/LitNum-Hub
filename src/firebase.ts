import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBGphq1cTjoUNLQ0UKJvB9z7BAAAYJrb6E',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'litnum-83c15.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'litnum-83c15',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'litnum-83c15.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '688886517169',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:688886517169:web:9b88519273325da9414190',
}

export const firebaseApp = initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp)
export const firestore = getFirestore(firebaseApp)
