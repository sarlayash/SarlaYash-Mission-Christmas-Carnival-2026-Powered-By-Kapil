import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyD4Ji_owu1t4lbXNsF6GEiruGYDF1zsX0U',
  authDomain: 'sarlayash-mission-day-2.firebaseapp.com',
  projectId: 'sarlayash-mission-day-2',
  storageBucket: 'sarlayash-mission-day-2.firebasestorage.app',
  messagingSenderId: '805370423564',
  appId: '1:805370423564:web:9e7dff20bf2b3518104129',
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});
