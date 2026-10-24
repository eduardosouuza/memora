import { MockMemoryExtractor, MockSttProvider, processCapture, type ObjectStorage } from '@memora/ai';
import { ProcessCaptureJob } from '@memora/contracts';
import type { MemoraRepository } from '@memora/database';

/** Valida o payload (somente IDs; .strict() rejeita conteúdo) e executa o pipeline. */
export function makeHandler(repo: MemoraRepository, storage: ObjectStorage) {
  const deps = { repo, storage, stt: new MockSttProvider(), extractor: new MockMemoryExtractor() };
  return async (data: unknown) => processCapture(deps, ProcessCaptureJob.parse(data));
}
