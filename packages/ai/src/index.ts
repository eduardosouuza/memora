import type { MemoraRepository, NewMemory, SegmentRow } from '@memora/database';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ObjectStorage } from './storage';

export * from './storage';

/** Interface substituível de STT. */
export interface SttProvider {
  readonly id: string;
  transcribe(input: { audio: Uint8Array; mime: string; locale: string }): Promise<
    { startMs: number; endMs: number; text: string }[]
  >;
}

/**
 * STT MOCK — NÃO transcreve áudio. Interpreta os bytes enviados como texto UTF-8 (em dev, o
 * "áudio" enviado ao storage é um arquivo de texto) e divide em frases com timestamps sintéticos.
 */
export class MockSttProvider implements SttProvider {
  readonly id = 'mock';
  async transcribe(input: { audio: Uint8Array }) {
    const sentences = new TextDecoder('utf-8', { fatal: false })
      .decode(input.audio)
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    let t = 0;
    return sentences.map((text) => {
      const startMs = t;
      t += Math.max(500, text.length * 60);
      return { startMs, endMs: t, text };
    });
  }
}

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
  readonly id = 'mock-extractor-v1';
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
    const segs = await repo.addSegments(job.userId, job.captureId, raw);
    const extracted = await extractor.extract(segs);
    const mems: NewMemory[] = extracted.flatMap((e) => {
      const seg = segs[e.segmentIndex];
      if (!seg) return [];
      return [
        {
          type: e.type,
          content: e.content,
          confidence: e.confidence,
          evidence: [{ sessionId: job.captureId, segmentId: seg.id, quote: seg.text }],
        },
      ];
    });
    await repo.addMemories(job.userId, mems);
    await repo.setCaptureStatus(job.userId, job.captureId, 'ready');
    return { segments: segs.length, memories: mems.length };
  } catch (e) {
    await repo.setCaptureStatus(job.userId, job.captureId, 'failed');
    throw e;
  }
}
