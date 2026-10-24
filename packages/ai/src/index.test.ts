import { createHash } from 'node:crypto';
import { InMemoryRepository } from '@memora/database';
import { describe, expect, it } from 'vitest';
import { InMemoryStorage, MockMemoryExtractor, MockSttProvider, processCapture } from './index';

async function setup(text: string, tamper = false) {
  const repo = new InMemoryRepository();
  const storage = new InMemoryStorage();
  const c = await repo.createCapture('u1', { source: 'audio_session', locale: 'pt-BR', consentPolicyVersion: '2026-10' });
  const bytes = new TextEncoder().encode(text);
  const key = `users/u1/captures/${c.id}/audio`;
  await repo.upsertMediaAsset('u1', {
    sessionId: c.id,
    objectKey: key,
    mime: 'audio/m4a',
    sizeBytes: bytes.byteLength,
    checksumSha256: createHash('sha256').update(bytes).digest('hex'),
  });
  storage.objects.set(key, tamper ? new TextEncoder().encode(text + '!') : bytes);
  const deps = { repo, storage, stt: new MockSttProvider(), extractor: new MockMemoryExtractor() };
  return { repo, c, deps };
}

describe('pipeline mock', () => {
  it('gera segmentos e memórias com evidência', async () => {
    const { repo, c, deps } = await setup('Preciso comprar pão. Gosto de café forte.');
    expect(await processCapture(deps, { userId: 'u1', captureId: c.id })).toEqual({ segments: 2, memories: 2 });
    const mems = await repo.listMemories('u1');
    expect(mems.map((m) => m.type).sort()).toEqual(['preference', 'task']);
    expect(mems.every((m) => m.evidence.length === 1)).toBe(true);
    expect((await repo.getCapture('u1', c.id))?.status).toBe('ready');
    expect((await repo.getMediaAsset('u1', c.id))?.status).toBe('verified');
    // reprocessamento é idempotente
    expect(await processCapture(deps, { userId: 'u1', captureId: c.id })).toEqual({ segments: 0, memories: 0 });
  });
  it('rejeita objeto adulterado (checksum)', async () => {
    const { repo, c, deps } = await setup('Oi.', true);
    await expect(processCapture(deps, { userId: 'u1', captureId: c.id })).rejects.toThrow('checksum_mismatch');
    expect((await repo.getCapture('u1', c.id))?.status).toBe('failed');
  });
  it('falha para captura de outro usuário', async () => {
    const { c, deps } = await setup('x.');
    await expect(processCapture(deps, { userId: 'u2', captureId: c.id })).rejects.toThrow();
  });
});
