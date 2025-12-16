import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCLMXV7kAKiezjm-Wdfjp_0GJJOS1DLsiU",
  authDomain: "marketpriceapp.firebaseapp.com",
  projectId: "marketpriceapp",
  storageBucket: "marketpriceapp.firebasestorage.app",
  messagingSenderId: "332685481140",
  appId: "1:332685481140:web:8cf321d70c91202f0773e1"
};

// Firebase'i başlat
const app = initializeApp(firebaseConfig);

// Firestore veritabanı
export const db = getFirestore(app);

// Authentication (sonra kullanacağız)
export const auth = getAuth(app);

export default app;