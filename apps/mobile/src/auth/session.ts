/** Firebase owns token refresh. Tokens and passwords are never stored in AsyncStorage. */
export interface SessionUser {
  uid: string;
  email: string | null;
  getIdToken(forceRefresh?: boolean): Promise<string>;
}
let current: SessionUser | null = null;
let generation = 0;
const listeners = new Set<() => void>();
export function setSessionUser(user: SessionUser | null): void {
  if (current !== user) generation++;
  current = user;
  for (const listener of listeners) listener();
}
export function getSessionUser(): SessionUser | null { return current; }
export function getSessionGeneration(): number { return generation; }
export function getSessionUserId(): string | null { return current?.uid ?? null; }
export async function getSessionToken(expectedUid?: string): Promise<string | null> {
  const user = current;
  if (!user || (expectedUid !== undefined && user.uid !== expectedUid)) return null;
  try {
    const token = await user.getIdToken();
    // A refresh may finish after sign-out or an account switch.
    return current === user ? token : null;
  } catch { return null; }
}
export function onSessionTokenChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
