# ADR 0007 — Busca híbrida de memórias (MEM-006)

**Status:** aceito (F1)

## Decisão
- Dois caminhos independentes, ambos com `user_id` (do JWT) no `WHERE` antes do ranking: FTS Postgres (`portuguese`, termos em OR via `plainto_tsquery`, coluna gerada `content_tsv` + GIN) e pgvector (distância de cosseno, HNSW, `hnsw.iterative_scan=relaxed_order` para não perder recall com filtro). O join memória↔embedding exige o mesmo `user_id` dos dois lados.
- Fusão por Reciprocal Rank Fusion (k=60), sem normalizar escalas diferentes.
- Limiares: lexical `ts_rank > minLexicalRank` (padrão 0); vetorial `similaridade ≥ minSimilarity` (padrão 0,75 — provisório até evals).
- Deduplicação por id e por conteúdo normalizado (acentos/pontuação), unindo citações.
- Memórias sem evidência não são citáveis e não retornam. Sem resultado ⇒ `{ status: 'no_evidence' }` explícito.
- Embeddings via interface injetável `EmbeddingProvider` (1536 dims, `model_id`/`embedding_version`); este pacote não depende de `packages/ai`.

## Consequências
- Migração `0004_hybrid_search` (apenas coluna gerada e índices; reversível).
- Reranking, limites de tokens e RLS ficam para etapas seguintes.
