import { getApp, getApps, initializeApp } from 'firebase/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
// Firebase's package exports the React Native declaration through the
// bundler condition; TypeScript on Node resolves the browser declaration.
// @ts-expect-error Expo resolves the React Native export at bundle time.
import { getReactNativePersistence } from 'firebase/auth';
import { getAuth, initializeAuth, type Auth } from 'firebase/auth';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
};
export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);
let auth: Auth | undefined;
export function firebaseAuth(): Auth {
  if (!firebaseConfigured) throw new Error('firebase_not_configured');
  if (!auth) {
    const existing = getApps().some((app) => app.name === 'memora');
    const app = existing ? getApp('memora') : initializeApp(config, 'memora');
    if (existing || Platform.OS === 'web') {
      auth = getAuth(app);
    } else {
      auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    }
    auth.languageCode = 'pt-BR';
  }
  return auth;
}
