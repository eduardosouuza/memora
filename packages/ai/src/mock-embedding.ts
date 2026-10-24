import { createHash } from 'node:crypto';
import { estimateTokens, type CallCtx, type EmbeddingProvider, type Usage } from './providers';

/**
 * Embeddings MOCK: vetor derivado de SHA-256 do texto normalizado, L2-normalizado.
 * Determinístico, mas SEM semântica (textos parecidos não ficam próximos). Apenas para dev/test.
 */
export class MockEmbeddingProvider implements EmbeddingProvider {
  readonly id = 'mock';
  readonly version = '1';
  readonly model = 'sha256-hash';
  constructor(readonly dimensions: number = 64) {}

  async embed(texts: string[], ctx: CallCtx): Promise<{ vectors: number[][]; usage: Usage }> {
    const usage: Usage = { embeddedTokens: texts.reduce((n, t) => n + estimateTokens(t), 0) };
    ctx.budget?.reserve(usage, this.id);
    const vectors = texts.map((t) => this.vector(t.normalize('NFC').trim().toLowerCase()));
    ctx.budget?.commit(usage);
    return { vectors, usage };
  }

  private vector(text: string): number[] {
    const out: number[] = [];
    for (let block = 0; out.length < this.dimensions; block++) {
      const h = createHash('sha256').update(`${block}:${text}`).digest();
      for (let i = 0; i < h.length && out.length < this.dimensions; i++) out.push(h[i]! / 127.5 - 1);
    }
    const norm = Math.hypot(...out) || 1;
    return out.map((v) => v / norm);
  }
}
