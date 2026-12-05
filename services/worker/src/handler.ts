import { TranscriptMemoryExtractor, MockSttProvider, processCapture, type ObjectStorage, type SttProvider } from '@memora/ai';
import { ProcessCaptureJob } from '@memora/contracts';
import type { MemoraRepository } from '@memora/database';

/** Valida o payload (somente IDs; .strict() rejeita conteúdo) e executa o pipeline. */
export function makeHandler(repo: MemoraRepository, storage: ObjectStorage, stt: SttProvider = new MockSttProvider()) {
  const deps = { repo, storage, stt, extractor: new TranscriptMemoryExtractor() };
  return async (data: unknown) => processCapture(deps, ProcessCaptureJob.parse(data));
}
