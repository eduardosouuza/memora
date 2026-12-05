import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { firebaseAuth, firebaseConfigured } from './firebase';
import { getSessionUser, onSessionTokenChange, setSessionUser } from './session';

export function AuthProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!firebaseConfigured) return;
    try { return onIdTokenChanged(firebaseAuth(), setSessionUser, () => setSessionUser(null)); }
    catch { setSessionUser(null); }
  }, []);
  return children;
}
export function useSessionUser() {
  return useSyncExternalStore(onSessionTokenChange, getSessionUser, () => null);
}
