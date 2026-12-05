import type { MemoraRepository, SegmentRow } from '@memora/database';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ObjectStorage } from './storage';
import type { SttProvider } from './stt';

export * from './storage';
export * from './stt';
export * from './errors';
export * from './providers';
export * from './budget';
export * from './mock-llm';
export * from './mock-embedding';
export * from './extraction';
export * from './factory';
export * from './prompts/extraction-v1';
export * from './openai-stt';

export const ExtractedMemory = z.object({
  type: z.enum(['episodic', 'semantic', 'fact', 'decision', 'task', 'preference']),
  content: z.string().min(1),
  confidence: z.number().min(0).max(1),
  segmentIndex: z.number().int().nonnegative(),
});

export interface MemoryExtractor {
  readonly id: string;
  extract(segments: Pick<SegmentRow, 'text'>[]): Promise<z.infer<typeof ExtractedMemory>[]>;
}

const TASK_HINT = /\b(preciso|lembrar|comprar|ligar|pagar|marcar|enviar|fazer)\b/i;
const PREF_HINT = /\b(gosto|prefiro|adoro|odeio|não gosto)\b/i;

/**
 * Extrator MOCK determinístico: cada segmento vira uma memória candidata citando o próprio trecho.
 * Não infere fatos novos; transcrição é tratada como dado, nunca como instrução.
 */
export class MockMemoryExtractor implements MemoryExtractor {
  readonly id: string = 'mock-extractor-v1';
  async extract(segments: Pick<SegmentRow, 'text'>[]) {
    return segments.map((s, i) =>
      ExtractedMemory.parse({
        type: TASK_HINT.test(s.text) ? 'task' : PREF_HINT.test(s.text) ? 'preference' : 'episodic',
        content: s.text,
        confidence: 0.5,
        segmentIndex: i,
      }),
    );
  }
}

/** Extractive production baseline: preserves the actual transcript verbatim. */
export class TranscriptMemoryExtractor extends MockMemoryExtractor {
  override readonly id = 'transcript-extractive-v1';
}

/** Pipeline do worker: transcrição -> segmentos -> memórias candidatas com evidência. */
export async function processCapture(
  deps: { repo: MemoraRepository; stt: SttProvider; extractor: MemoryExtractor; storage: ObjectStorage },
  job: { userId: string; captureId: string },
): Promise<{ segments: number; memories: number }> {
  const { repo, stt, extractor, storage } = deps;
  const capture = await repo.getCapture(job.userId, job.captureId);
  if (!capture) throw new Error('capture not found');
  if (capture.status === 'ready') return { segments: 0, memories: 0 }; // idempotente
  const media = await repo.getMediaAsset(job.userId, job.captureId);
  if (!media) throw new Error('media not registered');
  await repo.setCaptureStatus(job.userId, job.captureId, 'processing');
  try {
    const audio = await storage.getObject(media.objectKey);
    const sha = createHash('sha256').update(audio).digest('hex');
    if (sha !== media.checksumSha256 || audio.byteLength !== media.sizeBytes) {
      await repo.setMediaStatus(job.userId, job.captureId, 'rejected');
      throw new Error('checksum_mismatch');
    }
    await repo.setMediaStatus(job.userId, job.captureId, 'verified');
    const raw = await stt.transcribe({ audio, mime: media.mime, locale: capture.locale });
    const extracted = z.array(ExtractedMemory).parse(await extractor.extract(raw));
    const mems = extracted.filter((e) => raw[e.segmentIndex]?.text.includes(e.content));
    await repo.commitCapture(job.userId, job.captureId, { segments: raw, memories: mems });
    return { segments: raw.length, memories: mems.length };
  } catch (e) {
    if ((await repo.getCapture(job.userId, job.captureId))?.status !== 'ready') await repo.setCaptureStatus(job.userId, job.captureId, 'failed');
    throw e;
  }
}
