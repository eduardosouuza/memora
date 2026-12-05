import { processCapture, TranscriptMemoryExtractor, MockSttProvider, type ObjectStorage, type SttProvider } from '@memora/ai';
import { PROCESS_CAPTURE_QUEUE } from '@memora/contracts';
import type { MemoraRepository } from '@memora/database';
import { Queue } from 'bullmq';

/** Somente IDs na fila (nenhum conteúdo privado em Redis). */
export interface CaptureJob {
  userId: string;
  captureId: string;
}
export interface JobQueue {
  readonly kind: 'inline' | 'bullmq';
  enqueue(job: CaptureJob): Promise<void>;
  close(): Promise<void>;
}

/** Sem Redis (dev/test): processa no mesmo processo. Explicitamente identificado em /health. */
export class InlineQueue implements JobQueue {
  readonly kind = 'inline' as const;
  constructor(
    private readonly repo: MemoraRepository,
    private readonly storage: ObjectStorage,
    private readonly stt: SttProvider = new MockSttProvider(),
  ) {}
  async enqueue(job: CaptureJob) {
    await processCapture(
      { repo: this.repo, storage: this.storage, stt: this.stt, extractor: new TranscriptMemoryExtractor() },
      { userId: job.userId, captureId: job.captureId },
    );
  }
  async close() {}
}

export class BullJobQueue implements JobQueue {
  readonly kind = 'bullmq' as const;
  private readonly q: Queue;
  constructor(redisUrl: string) {
    const u = new URL(redisUrl);
    this.q = new Queue(PROCESS_CAPTURE_QUEUE, {
      connection: { host: u.hostname, port: Number(u.port || 6379), password: u.password || undefined },
    });
  }
  async enqueue(job: CaptureJob) {
    const existing = await this.q.getJob(job.captureId);
    if (existing) {
      const state = await existing.getState();
      if (state === 'failed' || state === 'completed') await existing.retry(state);
      return;
    }
    await this.q.add('process', { userId: job.userId, captureId: job.captureId }, {
      jobId: job.captureId, // idempotência: uma execução por captura
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 1000,
      removeOnFail: 1000,
    });
  }
  async close() {
    await this.q.close();
  }
}

