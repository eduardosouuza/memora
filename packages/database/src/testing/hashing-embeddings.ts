import { EMBEDDING_DIMENSIONS, type EmbeddingProvider } from '../hybrid-search';

/**
 * SOMENTE PARA TESTES: embeddings determinísticos por hashing de tokens (bag-of-words).
 * Não é um modelo semântico e não deve ser usado em produção.
 */
export class HashingEmbeddingProvider implements EmbeddingProvider {
  readonly modelId = 'test-hashing';
  readonly version = 1;
  readonly dimensions = EMBEDDING_DIMENSIONS;
  /** Sinônimos opcionais para simular casamento semântico sem sobreposição lexical. */
  constructor(private readonly synonyms: Record<string, string> = {}) {}
  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((t) => {
      const v = new Array<number>(this.dimensions).fill(0);
      const toks = t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 2);
      for (const raw of toks) {
        const tok = this.synonyms[raw] ?? raw;
        let h = 2166136261;
        for (let i = 0; i < tok.length; i++) h = Math.imul(h ^ tok.charCodeAt(i), 16777619);
        v[(h >>> 0) % this.dimensions]! += 1;
      }
      const n = Math.hypot(...v) || 1;
      return v.map((x) => x / n);
    });
  }
}
