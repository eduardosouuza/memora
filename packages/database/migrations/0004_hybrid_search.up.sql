-- MEM-006: índices para busca híbrida tenant-scoped (FTS + pgvector).
-- tsvector materializado (coluna gerada) para FTS em pt-BR sem recomputar por consulta.
ALTER TABLE memories
  ADD COLUMN content_tsv tsvector GENERATED ALWAYS AS (to_tsvector('portuguese', content)) STORED;
CREATE INDEX memories_content_tsv ON memories USING GIN (content_tsv);
-- Filtros de data por usuário (from/to sobre created_at).
CREATE INDEX memories_user_status_created ON memories (user_id, status, created_at);

-- Vetorial: ANN por similaridade de cosseno + filtro por usuário/modelo/versão.
CREATE INDEX memory_embeddings_vector_hnsw ON memory_embeddings USING hnsw (vector vector_cosine_ops);
CREATE INDEX memory_embeddings_user_model ON memory_embeddings (user_id, model_id, embedding_version);

-- Evidência por fonte genérica (citações por source_id).
CREATE INDEX memory_evidence_user_source ON memory_evidence (user_id, source_id) WHERE source_id IS NOT NULL;
