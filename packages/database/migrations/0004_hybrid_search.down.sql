DROP INDEX IF EXISTS memory_evidence_user_source;
DROP INDEX IF EXISTS memory_embeddings_user_model;
DROP INDEX IF EXISTS memory_embeddings_vector_hnsw;
DROP INDEX IF EXISTS memories_user_status_created;
DROP INDEX IF EXISTS memories_content_tsv;
ALTER TABLE memories DROP COLUMN IF EXISTS content_tsv;
