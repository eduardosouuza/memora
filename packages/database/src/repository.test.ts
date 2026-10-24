import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { InMemoryRepository, PostgresRepository, type MemoraRepository } from './repository';
import { migrateUp } from './migrator';

function suite(name: string, make: () => Promise<MemoraRepository>) {
  describe(name, () => {
    let repo: MemoraRepository;
    beforeAll(async () => {
      repo = await make();
      await repo.ensureUser('user-a');
      await repo.ensureUser('user-b');
    });
    it('isola usuários e propaga exclusão', async () => {
      const c = await repo.createCapture('user-a', { source: 'audio_session', locale: 'pt-BR', consentPolicyVersion: '2026-10' });
      expect(await repo.getCapture('user-b', c.id)).toBeNull();
      await expect(repo.addSegments('user-b', c.id, [{ startMs: 0, endMs: 1, text: 'x' }])).rejects.toThrow();
      const [seg] = await repo.addSegments('user-a', c.id, [
        { startMs: 0, endMs: 1000, text: 'O livro recomendado foi Duna' },
      ]);
      await repo.addMemories('user-a', [
        {
          type: 'semantic',
          content: 'O livro recomendado foi Duna',
          confidence: 0.6,
          evidence: [{ sessionId: c.id, segmentId: seg!.id, quote: 'O livro recomendado foi Duna' }],
        },
      ]);
      expect((await repo.searchMemories('user-a', 'qual livro recomendado?', 5)).length).toBe(1);
      expect(await repo.searchMemories('user-b', 'livro recomendado', 5)).toEqual([]);
      await expect(
        repo.upsertMediaAsset('user-b', { sessionId: c.id, objectKey: 'k-b', mime: 'audio/m4a', sizeBytes: 1, checksumSha256: 'a'.repeat(64) }),
      ).rejects.toThrow();
      await repo.upsertMediaAsset('user-a', { sessionId: c.id, objectKey: `k-${c.id}`, mime: 'audio/m4a', sizeBytes: 1, checksumSha256: 'a'.repeat(64) });
      expect(await repo.getMediaAsset('user-b', c.id)).toBeNull();
      expect((await repo.getMediaAsset('user-a', c.id))?.status).toBe('pending');
      expect(await repo.deleteCapture('user-b', c.id)).toBeNull();
      expect(await repo.deleteCapture('user-a', c.id)).toEqual({ objectKeys: [`k-${c.id}`] });
      expect(await repo.getMediaAsset('user-a', c.id)).toBeNull();
      expect(await repo.listSegments('user-a', c.id)).toEqual([]);
      expect((await repo.listMemories('user-a')).filter((m) => m.content.includes('Duna'))).toEqual([]);
    });
  });
}

suite('InMemoryRepository', async () => new InMemoryRepository());

const url = process.env.DATABASE_URL;
if (url) {
  const pool = new Pool({ connectionString: url });
  afterAll(() => pool.end());
  suite('PostgresRepository (integração)', async () => {
    const c = await pool.connect();
    try {
      await migrateUp(c);
    } finally {
      c.release();
    }
    return new PostgresRepository(pool);
  });
}
