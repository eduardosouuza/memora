import { describe, expect, it } from 'vitest';
import { InMemoryRepository } from './repository';

describe('publicação de captura', () => {
  it('publicação repetida não duplica; captura excluída não ressuscita', async () => {
    const repo = new InMemoryRepository();
    const capture = await repo.createCapture('a', { source: 'audio_session', locale: 'pt-BR', consentPolicyVersion: 'v1' });
    const data = { segments: [{ startMs: 100, endMs: 500, text: 'Comprar pão' }], memories: [{ type: 'task' as const, content: 'Comprar pão', confidence: 0.5, segmentIndex: 0 }] };
    await Promise.all([repo.commitCapture('a', capture.id, data), repo.commitCapture('a', capture.id, data)]);
    expect(await repo.listSegments('a', capture.id)).toHaveLength(1);
    expect(await repo.listMemories('a')).toHaveLength(1);
    await repo.setCaptureStatus('a', capture.id, 'failed');
    expect((await repo.getCapture('a', capture.id))?.status).toBe('ready');
    const memory = (await repo.listMemories('a'))[0]!;
    await repo.confirmTask('a', memory.id);
    await repo.deleteCapture('a', capture.id);
    expect(await repo.listTasks('a')).toEqual([]);
    await expect(repo.commitCapture('a', capture.id, data)).rejects.toThrow('not found');
    expect(await repo.listMemories('a')).toEqual([]);
  });
});
