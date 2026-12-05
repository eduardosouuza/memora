import { describe, expect, it, vi } from 'vitest';
import { backoffMs } from './backoff';
import { ApiCallError, createCapturesApi, type CapturesApi } from './capturesApi';
import { UploadQueue, type LocalFiles, type QueueItem, type QueueStore, type QueueDeps } from './queue';

const ID = '11111111-1111-4111-8111-111111111111';
const SHA = 'a'.repeat(64);

function memStore(initial: QueueItem[] = []): QueueStore & { data: QueueItem[] } {
  const s = {
    data: initial,
    load: async () => structuredClone(s.data),
    save: async (items: QueueItem[]) => {
      s.data = structuredClone(items);
    },
  };
  return s;
}

function setup(over: Partial<CapturesApi> = {}, filesOver: Partial<LocalFiles> = {}, store = memStore(), deps: Partial<QueueDeps> = {}) {
  let t = 1_000;
  const api: CapturesApi = {
    create: vi.fn(async () => ({ id: ID })),
    uploadUrl: vi.fn(async () => ({ objectKey: 'k', uploadUrl: 'https://s3.local/put', expiresInSeconds: 300 })),
    complete: vi.fn(async () => ({ status: 'queued' })),
    get: vi.fn(async () => ({ status: 'queued' as const })),
    ...over,
  };
  const files: LocalFiles = {
    stat: vi.fn(async () => ({ exists: true, sizeBytes: 1234 })),
    sha256Hex: vi.fn(async () => SHA),
    put: vi.fn(async () => 200),
    remove: vi.fn(async () => undefined),
    ...filesOver,
  };
  const online = { v: true };
  const q = new UploadQueue({ store, api, files, now: () => t, isOnline: async () => online.v, rand: () => 0, ...deps });
  return { q, api, files, store, online, advance: (ms: number) => (t += ms) };
}

const input = { localId: 'l1', fileUri: 'file:///a.m4a', mime: 'audio/m4a' as const, durationMs: 5000, consentPolicyVersion: '2026-10.f1', locale: 'pt-BR' };

describe('UploadQueue', () => {
  it('repete a persistência após falha local sem duplicar nem perder gravação', async () => {
    const store = memStore();
    const save = store.save;
    store.save = vi.fn().mockRejectedValueOnce(new Error('disk')).mockImplementation(save);
    const { q } = setup({}, {}, store);
    await expect(q.enqueue(input)).rejects.toThrow('disk');
    await q.enqueue(input);
    expect(store.data).toHaveLength(1);
    expect(store.data[0]?.fileUri).toBe(input.fileUri);
  });
  it('does not upload another account or legacy unowned audio', async () => {
    const { q, api, files } = setup({}, {}, memStore(), { getUserId: () => 'bob' });
    await q.enqueue({ ...input, ownerId: 'alice' });
    await q.enqueue({ ...input, localId: 'legacy' });
    expect(await q.process()).toBe('auth_required');
    expect(api.create).not.toHaveBeenCalled();
    expect(files.put).not.toHaveBeenCalled();
    expect(q.snapshot()).toHaveLength(2);
  });
  it('stops between steps on sign-out and resumes only for the original owner', async () => {
    let uid: string | null = 'alice';
    const create = vi.fn(async () => { uid = null; return { id: ID }; });
    const { q, api, store } = setup({ create }, {}, memStore(), { getUserId: () => uid });
    await q.enqueue({ ...input, ownerId: 'alice' });
    expect(await q.process()).toBe('auth_required');
    expect(store.data[0]?.step).toBe('pending_upload');
    uid = 'bob';
    expect(await q.process()).toBe('auth_required');
    expect(api.uploadUrl).not.toHaveBeenCalled();
    uid = 'alice';
    expect(await q.process()).toBe('progressed');
    expect(api.create).toHaveBeenCalledOnce();
    expect(store.data).toEqual([]);
  });
  it('fluxo feliz: create → upload-url → PUT → complete e apaga arquivo local', async () => {
    const { q, api, files, store } = setup();
    await q.enqueue(input);
    expect(await q.process()).toBe('progressed');
    expect(api.create).toHaveBeenCalledWith({ source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: '2026-10.f1', locale: 'pt-BR' });
    expect(api.uploadUrl).toHaveBeenCalledWith(ID, { mime: 'audio/m4a', sizeBytes: 1234, checksumSha256: SHA });
    expect(files.put).toHaveBeenCalledWith('file:///a.m4a', 'https://s3.local/put', 'audio/m4a');
    expect(api.complete).toHaveBeenCalledWith(ID);
    expect(files.remove).toHaveBeenCalledOnce();
    expect(store.data).toEqual([]);
  });

  it('offline: não chama API e mantém item', async () => {
    const { q, api, online, store } = setup();
    online.v = false;
    await q.enqueue(input);
    expect(await q.process()).toBe('offline');
    expect(api.create).not.toHaveBeenCalled();
    expect(store.data).toHaveLength(1);
  });

  it('erro transitório: backoff e retoma da etapa persistida após "reinício"', async () => {
    const put = vi.fn().mockResolvedValueOnce(0).mockResolvedValue(200);
    const first = setup({}, { put });
    await first.q.enqueue(input);
    await first.q.process();
    const saved = first.store.data[0]!;
    expect(saved.step).toBe('pending_upload');
    expect(saved.attempts).toBe(1);
    expect(saved.nextAttemptAt).toBeGreaterThan(1_000);
    expect(first.files.remove).not.toHaveBeenCalled();

    // Novo processo do app com o mesmo armazenamento.
    const second = setup({}, { put }, first.store);
    expect(await second.q.process()).toBe('idle'); // ainda em backoff
    second.advance(60_000);
    await second.q.process();
    expect(second.api.create).not.toHaveBeenCalled(); // não duplica captura
    expect(second.api.uploadUrl).toHaveBeenCalledOnce(); // nova URL assinada
    expect(second.store.data).toEqual([]);
  });

  it('401 pausa a fila sem gastar tentativas', async () => {
    const { q, store } = setup({ create: vi.fn(async () => Promise.reject(new ApiCallError(401, 'no_token'))) });
    await q.enqueue(input);
    expect(await q.process()).toBe('auth_required');
    expect(store.data[0]).toMatchObject({ step: 'pending_create', attempts: 0, lastErrorCode: 'no_token' });
  });

  it('erro 4xx permanente marca como falho e retry manual reabre', async () => {
    const { q, store } = setup({ uploadUrl: vi.fn().mockRejectedValueOnce(new ApiCallError(400, 'invalid_state')).mockResolvedValue({ objectKey: 'k', uploadUrl: 'https://s3.local/put', expiresInSeconds: 300 }) });
    await q.enqueue(input);
    await q.process();
    expect(store.data[0]?.step).toBe('failed');
    await q.retry('l1');
    await q.process();
    expect(store.data).toEqual([]);
  });

  it('complete já aplicado antes de crash (invalid_state + status queued) conclui', async () => {
    const { q, store, api } = setup({ complete: vi.fn(async () => Promise.reject(new ApiCallError(400, 'invalid_state'))) });
    await q.enqueue(input);
    await q.process();
    expect(api.get).toHaveBeenCalledWith(ID);
    expect(store.data).toEqual([]);
  });

  it('arquivo local ausente falha sem chamar API', async () => {
    const { q, api, store } = setup({}, { stat: vi.fn(async () => ({ exists: false, sizeBytes: 0 })) });
    await q.enqueue(input);
    await q.process();
    expect(api.create).not.toHaveBeenCalled();
    expect(store.data[0]).toMatchObject({ step: 'failed', lastErrorCode: 'local_file_missing' });
  });

  it('esgota tentativas transitórias e marca falho', async () => {
    const { q, store, advance } = setup({ create: vi.fn(async () => Promise.reject(new ApiCallError(503, 'down'))) });
    await q.enqueue(input);
    for (let i = 0; i < 12; i++) {
      await q.process();
      advance(3_600_000);
    }
    expect(store.data[0]?.step).toBe('failed');
  });

  it('enqueue é idempotente por localId', async () => {
    const { q, store } = setup();
    await q.enqueue(input);
    await q.enqueue(input);
    expect(store.data).toHaveLength(1);
  });
});

describe('backoffMs', () => {
  it('cresce e respeita teto', () => {
    expect(backoffMs(0, { rand: () => 1 })).toBe(2000);
    expect(backoffMs(3, { rand: () => 1 })).toBe(16000);
    expect(backoffMs(30, { rand: () => 1 })).toBe(600000);
    expect(backoffMs(3, { rand: () => 0 })).toBe(8000);
  });
});

describe('createCapturesApi', () => {
  it('sem token => 401 sem chamada de rede', async () => {
    const f = vi.fn();
    const api = createCapturesApi('http://x', async () => null, f as unknown as typeof fetch);
    await expect(api.complete(ID)).rejects.toMatchObject({ status: 401 });
    expect(f).not.toHaveBeenCalled();
  });
  it('envia Bearer e valida resposta com Zod', async () => {
    const f = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ objectKey: 'k', uploadUrl: 'https://u', expiresInSeconds: 300 }) }));
    const api = createCapturesApi('http://x/', async () => 'tok', f as unknown as typeof fetch);
    await api.uploadUrl(ID, { mime: 'audio/m4a', sizeBytes: 1, checksumSha256: SHA });
    expect(f).toHaveBeenCalledWith(`http://x/v1/captures/${ID}/upload-url`, expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer tok' }) }));
  });
  it('mapeia erro da API para código', async () => {
    const f = vi.fn(async () => ({ ok: false, status: 400, json: async () => ({ error: { code: 'invalid_state', message: 'x' } }) }));
    const api = createCapturesApi('http://x', async () => 't', f as unknown as typeof fetch);
    await expect(api.complete(ID)).rejects.toMatchObject({ status: 400, code: 'invalid_state', transient: false });
  });
  it('falha de rede é transitória', async () => {
    const f = vi.fn(async () => {
      throw new Error('net');
    });
    const api = createCapturesApi('http://x', async () => 't', f as unknown as typeof fetch);
    await expect(api.complete(ID)).rejects.toMatchObject({ status: 0, transient: true });
  });
});
