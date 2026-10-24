ALTER TABLE capture_sessions DROP CONSTRAINT IF EXISTS capture_sessions_consent_owner, DROP COLUMN IF EXISTS consent_id;
DROP INDEX IF EXISTS consents_user_purpose;
ALTER TABLE memory_embeddings DROP CONSTRAINT IF EXISTS memory_embeddings_memory_owner, DROP COLUMN IF EXISTS user_id;
ALTER TABLE memory_evidence DROP CONSTRAINT IF EXISTS memory_evidence_memory_owner,
  DROP CONSTRAINT IF EXISTS memory_evidence_session_owner, DROP CONSTRAINT IF EXISTS memory_evidence_segment_owner,
  DROP COLUMN IF EXISTS user_id;
ALTER TABLE media_assets DROP CONSTRAINT IF EXISTS media_assets_session_owner,
  DROP CONSTRAINT IF EXISTS media_assets_one_per_session, DROP COLUMN IF EXISTS verified_at, DROP COLUMN IF EXISTS status;
ALTER TABLE transcript_segments DROP CONSTRAINT IF EXISTS transcript_segments_session_owner;
ALTER TABLE consents DROP CONSTRAINT IF EXISTS consents_id_user;
ALTER TABLE transcript_segments DROP CONSTRAINT IF EXISTS transcript_segments_id_user;
ALTER TABLE memories DROP CONSTRAINT IF EXISTS memories_id_user;
ALTER TABLE capture_sessions DROP CONSTRAINT IF EXISTS capture_sessions_id_user;
