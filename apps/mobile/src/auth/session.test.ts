import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSessionToken, getSessionUserId, onSessionTokenChange, setSessionUser } from './session';

afterEach(() => setSessionUser(null));
describe('session boundary', () => {
  it('asks Firebase for a refreshed token and refuses another owner', async () => {
    const getIdToken = vi.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('refreshed');
    setSessionUser({ uid: 'alice', email: null, getIdToken });
    expect(await getSessionToken('bob')).toBeNull();
    expect(getIdToken).not.toHaveBeenCalled();
    expect(await getSessionToken('alice')).toBe('first');
    expect(await getSessionToken('alice')).toBe('refreshed');
  });
  it('discards a refresh that finishes after sign-out', async () => {
    let resolve!: (token: string) => void;
    setSessionUser({ uid: 'alice', email: null, getIdToken: () => new Promise<string>((done) => { resolve = done; }) });
    const pending = getSessionToken();
    setSessionUser(null);
    resolve('stale-token');
    expect(await pending).toBeNull();
    expect(getSessionUserId()).toBeNull();
  });
  it('notifies queue listeners and handles refresh failure without leaking errors', async () => {
    const listener = vi.fn();
    const unsubscribe = onSessionTokenChange(listener);
    setSessionUser({ uid: 'alice', email: null, getIdToken: async () => { throw new Error('private upstream response'); } });
    expect(listener).toHaveBeenCalledOnce();
    expect(await getSessionToken()).toBeNull();
    unsubscribe();
    setSessionUser(null);
    expect(listener).toHaveBeenCalledOnce();
  });
});
