import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  buildAnswer,
  dedupeHits,
  fuseRrf,
  NO_EVIDENCE_MESSAGE,
  PostgresHybridSearch,
  toVectorLiteral,
  type HybridHit,
} from './hybrid-search';
import { migrateUp } from './migrator';
import { PostgresRepository } from './repository';
import { HashingEmbeddingProvider } from './testing/hashing-embeddings';

const hit = (p: Partial<HybridHit>): HybridHit => ({
  memoryId: 'm',
  content: 'x',
  type: 'fact',
  createdAt: new Date(0),
  score: 0,
  lexicalRank: null,
  similarity: null,
  citations: [],
  ...p,
});

describe('fusão e deduplicação (unitário)', () => {
  it('RRF soma contribuições e favorece itens presentes nos dois caminhos', () => {
    const s = fuseRrf([
      [{ id: 'a', rank: 1 }, { id: 'b', rank: 2 }],
      [{ id: 'b', rank: 1 }, { id: 'c', rank: 2 }],
    ]);
    expect(s.get('b')).toBeCloseTo(1 / 62 + 1 / 61);
    expect([...s.entries()].sort((x, y) => y[1] - x[1])[0]![0]).toBe('b');
  });
  it('dedup por conteúdo normalizado mantém maior score e une citações', () => {
    const out = dedupeHits([
      hit({ memoryId: '1', content: 'Reunião às 10h!', score: 0.1, citations: [{ sourceId: 's1', sessionId: null, segmentId: null, quote: 'q' }] }),
      hit({ memoryId: '2', content: 'reuniao as 10h', score: 0.3, citations: [{ sourceId: 's2', sessionId: null, segmentId: null, quote: 'q' }] }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]!.memoryId).toBe('2');
    expect(out[0]!.citations.map((c) => c.sourceId).sort()).toEqual(['s1', 's2']);
  });
  it('sem citações => sem evidência explícito', () => {
    expect(buildAnswer([])).toEqual({ status: 'no_evidence', message: NO_EVIDENCE_MESSAGE, hits: [] });
    expect(buildAnswer([hit({})]).status).toBe('no_evidence');
  });
  it('valida dimensão do vetor', () => {
    expect(() => toVectorLiteral([1, 2])).toThrow();
  });
});

const url = process.env.DATABASE_URL;
describe.skipIf(!url)('PostgresHybridSearch (integração)', () => {
  const pool = new Pool({ connectionString: url });
  const emb = new HashingEmbeddingProvider({ automovel: 'carro', veiculo: 'carro' });
  const search = new PostgresHybridSearch(pool, emb);
  const repo = new PostgresRepository(pool);
  const A = `hs-a-${Date.now()}`;
  const B = `hs-b-${Date.now()}`;
  const ids: Record<string, string> = {};
  const sources: Record<string, string> = {};

  async function seed(user: string, key: string, content: string, createdAt?: string) {
    const c = await repo.createCapture(user, { source: 'text_note', locale: 'pt-BR', consentPolicyVersion: '2026-10' });
    const src = await pool.query(`INSERT INTO sources(user_id, source_type, capture_session_id) VALUES ($1,'capture',$2) RETURNING id`, [user, c.id]);
    const [m] = await repo.addMemories(user, [{ type: 'fact', content, confidence: 0.9, evidence: [{ sessionId: c.id, segmentId: null, quote: content }] }]);
    await pool.query('UPDATE memory_evidence SET source_id=$1 WHERE memory_id=$2 AND user_id=$3', [src.rows[0].id, m!.id, user]);
    if (createdAt) await pool.query('UPDATE memories SET created_at=$1 WHERE id=$2', [createdAt, m!.id]);
    expect(await search.indexMemory(user, m!.id)).toBe(true);
    ids[key] = m!.id;
    sources[key] = src.rows[0].id as string;
  }

  beforeAll(async () => {
    const c = await pool.connect();
    try {
      await migrateUp(c);
    } finally {
      c.release();
    }
    await repo.ensureUser(A);
    await repo.ensureUser(B);
    await seed(A, 'a-dentista', 'Consulta no dentista marcada para sexta às 15h', '2026-01-10T12:00:00Z');
    await seed(A, 'a-carro', 'O carro precisa de revisão em novembro', '2026-03-10T12:00:00Z');
    await seed(A, 'a-dup', 'consulta no dentista marcada para sexta as 15h', '2026-01-11T12:00:00Z');
    await seed(B, 'b-senha', 'A senha do wifi do escritório é girassol42');
    await seed(B, 'b-dentista', 'Consulta no dentista marcada para sexta às 15h');
    await seed(B, 'b-carro', 'O carro precisa de revisão em novembro');
  });
  afterAll(async () => {
    await pool.query('DELETE FROM users WHERE id = ANY($1)', [[A, B]]);
    await pool.end();
  });

  const bIds = () => [ids['b-senha'], ids['b-dentista'], ids['b-carro']];

  it('responde com citação de source_id e deduplica', async () => {
    const r = await search.answer(A, 'quando é a consulta no dentista?');
    expect(r.status).toBe('answered');
    if (r.status !== 'answered') return;
    expect(r.hits.filter((h) => h.content.toLowerCase().includes('dentista'))).toHaveLength(1);
    expect(r.sourceIds).toEqual(expect.arrayContaining([sources['a-dentista'], sources['a-dup']]));
    expect(r.sourceIds).not.toContain(sources['b-dentista']);
  });

  it('caminho vetorial encontra sinônimo sem sobreposição lexical', async () => {
    const o = { candidates: 10 };
    expect(await search.lexical(A, 'automóvel', o)).toEqual([]);
    const vec = await search.vector(A, 'revisão do automóvel em novembro', { ...o, minSimilarity: 0.5 });
    expect(vec.map((x) => x.id)).toContain(ids['a-carro']);
  });

  it('retorna "sem evidência" quando nada passa do limiar', async () => {
    const r = await search.answer(A, 'receita de bolo de chocolate');
    expect(r).toEqual({ status: 'no_evidence', message: NO_EVIDENCE_MESSAGE, hits: [] });
  });

  it('vazamento: A nunca recebe memórias de B (lexical, vetorial e fusão)', async () => {
    const o = { candidates: 50, minSimilarity: -1 };
    for (const q of ['senha do wifi do escritório girassol42', 'consulta dentista sexta', 'carro revisão novembro']) {
      const lex = await search.lexical(A, q, o);
      const vec = await search.vector(A, q, o);
      const fused = await search.search(A, q, { limit: 50, minSimilarity: -1 });
      for (const id of [...lex.map((x) => x.id), ...vec.map((x) => x.id), ...fused.map((x) => x.memoryId)]) {
        expect(bIds()).not.toContain(id);
      }
    }
    expect((await search.answer(A, 'senha do wifi girassol42')).status).toBe('no_evidence');
    expect((await search.answer(B, 'senha do wifi girassol42')).status).toBe('answered');
  });

  it('vazamento: indexMemory recusa memória de outro usuário', async () => {
    expect(await search.indexMemory(A, ids['b-senha']!)).toBe(false);
  });

  it('filtros de data aplicam-se aos dois caminhos', async () => {
    const r = await search.search(A, 'carro revisão consulta dentista', { from: new Date('2026-03-01T00:00:00Z'), minSimilarity: 0 });
    expect(r.map((h) => h.memoryId)).toEqual([ids['a-carro']]);
    const r2 = await search.search(A, 'carro revisão', { to: new Date('2026-02-01T00:00:00Z') });
    expect(r2.map((h) => h.memoryId)).not.toContain(ids['a-carro']);
  });

  it('userId vazio é rejeitado', async () => {
    await expect(search.search('', 'x')).rejects.toThrow('userId');
  });
});
