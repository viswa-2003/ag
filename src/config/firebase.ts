import { initializeApp } from 'firebase/app';
// @ts-ignore
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyBvf0SqW0D2FsAM_-HMdYsi8ISaoPmpLD0',
  authDomain: 'agri-app-eca7a.firebaseapp.com',
  projectId: 'agri-app-eca7a',
  storageBucket: 'agri-app-eca7a.firebasestorage.app',
  messagingSenderId: '735530496174',
  appId: '1:735530496174:web:29cbe32f48e1ca63577d3f',
  measurementId: 'G-1XVZXPVCGX',
};

const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
export const db = getFirestore(app);
export default app;
