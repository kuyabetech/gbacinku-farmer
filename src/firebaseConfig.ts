import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAIkx9ZjFc3Le1HVScl2McrpLEPltjOyuU",
  authDomain: "gbacinku-farmers.firebaseapp.com",
  projectId: "gbacinku-farmers",
  storageBucket: "gbacinku-farmers.firebasestorage.app",
  messagingSenderId: "941049513629",
  appId: "1:941049513629:web:954c2f0d39d2e380c47674"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
