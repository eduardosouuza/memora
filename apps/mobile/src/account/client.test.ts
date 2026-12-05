import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSessionUser } from '../auth/session';
import { accountClient } from './client';

afterEach(() => setSessionUser(null));
describe('cliente da conta', () => {
  it('descarta resposta que chega depois da troca de conta', async () => {
    const a = { uid: 'a', email: null, getIdToken: async () => 'token-a' };
    setSessionUser(a);
    let finish!: (r: Response) => void;
    const http = vi.fn<typeof fetch>().mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    const request = accountClient('http://api.test', http).memories();
    await vi.waitFor(() => expect(http).toHaveBeenCalled());
    setSessionUser({ uid: 'b', email: null, getIdToken: async () => 'token-b' });
    finish(Response.json([]));
    await expect(request).rejects.toMatchObject({ code: 'session_changed' });
  });
  it('não envia depois de logout durante renovação de token', async () => {
    let resolve!: (token: string) => void;
    setSessionUser({ uid: 'a', email: null, getIdToken: () => new Promise((r) => { resolve = r; }) });
    const http = vi.fn<typeof fetch>();
    const request = accountClient('http://api.test', http).note('Nota privada');
    setSessionUser(null); resolve('old-token');
    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(http).not.toHaveBeenCalled();
  });
  it('valida respostas e suporta DELETE vazio', async () => {
    setSessionUser({ uid: 'a', email: null, getIdToken: async () => 'token' });
    const http = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(accountClient('http://api.test', http).remove('id')).resolves.toBeUndefined();
    http.mockResolvedValue(Response.json([{ content: 'incomplete' }]));
    await expect(accountClient('http://api.test', http).memories()).rejects.toMatchObject({ code: 'invalid_response' });
  });
});
