import type { Pool } from 'pg';

/**
 * MEM-006 — Busca híbrida tenant-scoped (FTS Postgres + pgvector) com fusão RRF,
 * deduplicação e respostas com citação de fonte ou "sem evidência" explícito.
 *
 * Regras de segurança:
 * - `userId` é obrigatório e deve vir do JWT validado no servidor (nunca do cliente).
 * - Ambos os caminhos (lexical e vetorial) filtram por `user_id` NO SQL, antes do ranking,
 *   e o join memória↔embedding exige o mesmo `user_id` dos dois lados.
 * - Memórias sem evidência não são citáveis e não entram no resultado.
 */

/** Provedor de embeddings injetável (implementação real vive fora deste pacote). */
export interface EmbeddingProvider {
  readonly modelId: string;
  readonly version: number;
  readonly dimensions: number;
  embed(texts: string[]): Promise<number[][]>;
}

export const EMBEDDING_DIMENSIONS = 1536;
export const NO_EVIDENCE_MESSAGE = 'Sem evidência nas suas memórias para responder a isso.';

export interface HybridSearchOptions {
  limit?: number;
  /** Filtro inclusivo sobre memories.created_at. */
  from?: Date;
  /** Filtro exclusivo sobre memories.created_at. */
  to?: Date;
  /** Similaridade de cosseno mínima para o caminho vetorial (0..1). Padrão 0.75. */
  minSimilarity?: number;
  /** Rank FTS mínimo (ts_rank) para o caminho lexical. Padrão > 0 (qualquer casamento). */
  minLexicalRank?: number;
  /** Candidatos por caminho antes da fusão. Padrão 4×limit. */
  candidates?: number;
  /** Constante k do RRF. Padrão 60. */
  rrfK?: number;
}

export interface Citation {
  sourceId: string | null;
  sessionId: string | null;
  segmentId: string | null;
  quote: string;
}

export interface HybridHit {
  memoryId: string;
  content: string;
  type: string;
  createdAt: Date;
  score: number;
  lexicalRank: number | null;
  similarity: number | null;
  citations: Citation[];
}

export type MemoryAnswer =
  | { status: 'answered'; hits: HybridHit[]; sourceIds: string[] }
  | { status: 'no_evidence'; message: string; hits: [] };

export interface RankedCandidate {
  id: string;
  rank: number; // posição 1-based dentro do caminho
}

/** Reciprocal Rank Fusion: score(d) = Σ 1/(k + rank_i(d)). */
export function fuseRrf(lists: RankedCandidate[][], k = 60): Map<string, number> {
  const scores = new Map<string, number>();
  for (const list of lists) {
    for (const c of list) scores.set(c.id, (scores.get(c.id) ?? 0) + 1 / (k + c.rank));
  }
  return scores;
}

export function normalizeContent(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Deduplica por id e por conteúdo normalizado, mantendo o maior score e unindo citações. */
export function dedupeHits(hits: HybridHit[]): HybridHit[] {
  const byKey = new Map<string, HybridHit>();
  for (const h of [...hits].sort((a, b) => b.score - a.score)) {
    const key = normalizeContent(h.content);
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { ...h, citations: [...h.citations] });
      continue;
    }
    for (const c of h.citations) {
      if (!prev.citations.some((p) => p.sourceId === c.sourceId && p.sessionId === c.sessionId && p.segmentId === c.segmentId)) {
        prev.citations.push(c);
      }
    }
  }
  return [...byKey.values()];
}

export function buildAnswer(hits: HybridHit[]): MemoryAnswer {
  const cited = hits.filter((h) => h.citations.length > 0);
  if (cited.length === 0) return { status: 'no_evidence', message: NO_EVIDENCE_MESSAGE, hits: [] };
  const sourceIds = [...new Set(cited.flatMap((h) => h.citations.map((c) => c.sourceId)).filter((s): s is string => !!s))];
  return { status: 'answered', hits: cited, sourceIds };
}

export function toVectorLiteral(v: number[]): string {
  if (v.length !== EMBEDDING_DIMENSIONS) throw new Error(`embedding com ${v.length} dimensões; esperado ${EMBEDDING_DIMENSIONS}`);
  if (!v.every(Number.isFinite)) throw new Error('embedding contém valores não finitos');
  return `[${v.join(',')}]`;
}

function requireUser(userId: string): void {
  if (typeof userId !== 'string' || userId.trim() === '') throw new Error('userId obrigatório');
}

type Row = Record<string, unknown>;

export class PostgresHybridSearch {
  constructor(
    private readonly pool: Pool,
    private readonly embeddings: EmbeddingProvider,
  ) {
    if (embeddings.dimensions !== EMBEDDING_DIMENSIONS) {
      throw new Error(`provedor de embeddings deve ter ${EMBEDDING_DIMENSIONS} dimensões`);
    }
  }

  /** Gera e grava o embedding de uma memória do próprio usuário (FK composta garante o dono). */
  async indexMemory(userId: string, memoryId: string): Promise<boolean> {
    requireUser(userId);
    const m = await this.pool.query('SELECT content FROM memories WHERE id=$1 AND user_id=$2', [memoryId, userId]);
    const content = m.rows[0]?.content as string | undefined;
    if (content === undefined) return false;
    const [vec] = await this.embeddings.embed([content]);
    if (!vec) throw new Error('provedor de embeddings não retornou vetor');
    await this.pool.query(
      `INSERT INTO memory_embeddings(memory_id, user_id, model_id, embedding_version, vector)
       VALUES ($1,$2,$3,$4,$5::vector)
       ON CONFLICT (memory_id, model_id, embedding_version) DO UPDATE SET vector = EXCLUDED.vector`,
      [memoryId, userId, this.embeddings.modelId, this.embeddings.version, toVectorLiteral(vec)],
    );
    return true;
  }

  async lexical(userId: string, query: string, o: Required<Pick<HybridSearchOptions, 'candidates'>> & HybridSearchOptions) {
    requireUser(userId);
    const r = await this.pool.query(
      `SELECT m.id, ts_rank(m.content_tsv, qq.q) AS rank
       FROM memories m,
            -- termos em OR (perguntas em linguagem natural); ts_rank favorece mais termos casados
            (SELECT NULLIF(replace(plainto_tsquery('portuguese', $2)::text, ' & ', ' | '), '')::tsquery AS q) qq
       WHERE m.user_id = $1 AND m.status <> 'hidden'
         AND ($4::timestamptz IS NULL OR m.created_at >= $4)
         AND ($5::timestamptz IS NULL OR m.created_at <  $5)
         AND qq.q IS NOT NULL AND m.content_tsv @@ qq.q
         AND ts_rank(m.content_tsv, qq.q) > $6
       ORDER BY rank DESC, m.id LIMIT $3`,
      [userId, query, o.candidates, o.from ?? null, o.to ?? null, o.minLexicalRank ?? 0],
    );
    return r.rows.map((x: Row) => ({ id: x.id as string, score: Number(x.rank) }));
  }

  async vector(userId: string, query: string, o: Required<Pick<HybridSearchOptions, 'candidates'>> & HybridSearchOptions) {
    requireUser(userId);
    const [qv] = await this.embeddings.embed([query]);
    if (!qv) return [];
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // pgvector >= 0.8: continua a varredura HNSW quando o filtro por usuário descarta candidatos.
      await client.query("SET LOCAL hnsw.iterative_scan = 'relaxed_order'").catch(() => undefined);
      const r = await client.query(
        `SELECT m.id, 1 - (e.vector <=> $2::vector) AS similarity
         FROM memory_embeddings e
         JOIN memories m ON m.id = e.memory_id AND m.user_id = e.user_id
         WHERE e.user_id = $1 AND m.user_id = $1 AND m.status <> 'hidden'
           AND e.model_id = $3 AND e.embedding_version = $4
           AND ($6::timestamptz IS NULL OR m.created_at >= $6)
           AND ($7::timestamptz IS NULL OR m.created_at <  $7)
         ORDER BY e.vector <=> $2::vector LIMIT $5`,
        [userId, toVectorLiteral(qv), this.embeddings.modelId, this.embeddings.version, o.candidates, o.from ?? null, o.to ?? null],
      );
      await client.query('COMMIT');
      const min = o.minSimilarity ?? 0.75;
      return r.rows.map((x: Row) => ({ id: x.id as string, score: Number(x.similarity) })).filter((x) => x.score >= min);
    } catch (e) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
  }

  async search(userId: string, query: string, opts: HybridSearchOptions = {}): Promise<HybridHit[]> {
    requireUser(userId);
    const limit = Math.max(1, Math.min(opts.limit ?? 8, 50));
    if (query.trim() === '') return [];
    const o = { ...opts, candidates: Math.max(limit, opts.candidates ?? limit * 4) };
    const [lex, vec] = await Promise.all([this.lexical(userId, query, o), this.vector(userId, query, o)]);
    const fused = fuseRrf(
      [lex.map((x, i) => ({ id: x.id, rank: i + 1 })), vec.map((x, i) => ({ id: x.id, rank: i + 1 }))],
      opts.rrfK ?? 60,
    );
    const ids = [...fused.keys()];
    if (ids.length === 0) return [];
    // Hidratação também filtra por user_id (defesa em profundidade).
    const mem = await this.pool.query(
      'SELECT id, content, type, created_at FROM memories WHERE user_id=$1 AND id = ANY($2::uuid[])',
      [userId, ids],
    );
    const ev = await this.pool.query(
      `SELECT memory_id, source_id, session_id, segment_id, quote_span FROM memory_evidence
       WHERE user_id=$1 AND memory_id = ANY($2::uuid[])`,
      [userId, ids],
    );
    const lexMap = new Map(lex.map((x) => [x.id, x.score]));
    const vecMap = new Map(vec.map((x) => [x.id, x.score]));
    const hits: HybridHit[] = mem.rows.map((m: Row) => ({
      memoryId: m.id as string,
      content: m.content as string,
      type: m.type as string,
      createdAt: m.created_at as Date,
      score: fused.get(m.id as string) ?? 0,
      lexicalRank: lexMap.get(m.id as string) ?? null,
      similarity: vecMap.get(m.id as string) ?? null,
      citations: ev.rows
        .filter((e: Row) => e.memory_id === m.id)
        .map((e: Row) => ({
          sourceId: (e.source_id as string | null) ?? null,
          sessionId: (e.session_id as string | null) ?? null,
          segmentId: (e.segment_id as string | null) ?? null,
          quote: e.quote_span as string,
        })),
    }));
    return dedupeHits(hits.filter((h) => h.citations.length > 0))
      .sort((a, b) => b.score - a.score || a.memoryId.localeCompare(b.memoryId))
      .slice(0, limit);
  }

  /** Busca + montagem da resposta citável. Nunca retorna hits sem citação. */
  async answer(userId: string, query: string, opts: HybridSearchOptions = {}): Promise<MemoryAnswer> {
    return buildAnswer(await this.search(userId, query, opts));
  }
}
