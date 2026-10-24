import { createHash } from 'node:crypto';
import { InMemoryStorage } from '@memora/ai';
import { InMemoryRepository } from '@memora/database';
import { describe, expect, it } from 'vitest';
import { makeHandler } from './handler';

describe('worker handler', () => {
  it('rejeita payload inválido ou com conteúdo', async () => {
    const h = makeHandler(new InMemoryRepository(), new InMemoryStorage());
    await expect(h({ captureId: 'x' })).rejects.toThrow();
    await expect(
      h({ captureId: '00000000-0000-4000-8000-000000000000', userId: 'u', mockTranscript: 'segredo' }),
    ).rejects.toThrow();
  });
  it('processa captura', async () => {
    const repo = new InMemoryRepository();
    const storage = new InMemoryStorage();
    const c = await repo.createCapture('u', { source: 'audio_session', locale: 'pt-BR', consentPolicyVersion: '2026-10' });
    const bytes = new TextEncoder().encode('Oi.');
    await repo.upsertMediaAsset('u', {
      sessionId: c.id,
      objectKey: 'k',
      mime: 'audio/m4a',
      sizeBytes: bytes.byteLength,
      checksumSha256: createHash('sha256').update(bytes).digest('hex'),
    });
    storage.objects.set('k', bytes);
    expect(await makeHandler(repo, storage)({ captureId: c.id, userId: 'u' })).toEqual({ segments: 1, memories: 1 });
  });
});
