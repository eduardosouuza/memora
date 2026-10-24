-- Revisão A09: escopo por usuário em tabelas filhas, consentimento versionado e verificação de upload.

-- Chaves compostas (id, user_id) permitem FKs que garantem o mesmo dono em pai e filho.
ALTER TABLE capture_sessions ADD CONSTRAINT capture_sessions_id_user UNIQUE (id, user_id);
ALTER TABLE memories ADD CONSTRAINT memories_id_user UNIQUE (id, user_id);
ALTER TABLE transcript_segments ADD CONSTRAINT transcript_segments_id_user UNIQUE (id, user_id);
ALTER TABLE consents ADD CONSTRAINT consents_id_user UNIQUE (id, user_id);

ALTER TABLE transcript_segments
  ADD CONSTRAINT transcript_segments_session_owner
  FOREIGN KEY (session_id, user_id) REFERENCES capture_sessions(id, user_id) ON DELETE CASCADE;

ALTER TABLE media_assets
  ADD COLUMN status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  ADD COLUMN verified_at TIMESTAMPTZ,
  ADD CONSTRAINT media_assets_one_per_session UNIQUE (session_id),
  ADD CONSTRAINT media_assets_session_owner
  FOREIGN KEY (session_id, user_id) REFERENCES capture_sessions(id, user_id) ON DELETE CASCADE;

-- memory_evidence: user_id + FKs compostas para memória, sessão e segmento.
ALTER TABLE memory_evidence ADD COLUMN user_id TEXT;
UPDATE memory_evidence e SET user_id = m.user_id FROM memories m WHERE m.id = e.memory_id;
ALTER TABLE memory_evidence
  ALTER COLUMN user_id SET NOT NULL,
  ADD CONSTRAINT memory_evidence_memory_owner
    FOREIGN KEY (memory_id, user_id) REFERENCES memories(id, user_id) ON DELETE CASCADE,
  ADD CONSTRAINT memory_evidence_session_owner
    FOREIGN KEY (session_id, user_id) REFERENCES capture_sessions(id, user_id) ON DELETE CASCADE,
  ADD CONSTRAINT memory_evidence_segment_owner
    FOREIGN KEY (segment_id, user_id) REFERENCES transcript_segments(id, user_id) ON DELETE CASCADE;
CREATE INDEX memory_evidence_user ON memory_evidence (user_id, session_id);

ALTER TABLE memory_embeddings ADD COLUMN user_id TEXT;
UPDATE memory_embeddings x SET user_id = m.user_id FROM memories m WHERE m.id = x.memory_id;
ALTER TABLE memory_embeddings
  ALTER COLUMN user_id SET NOT NULL,
  ADD CONSTRAINT memory_embeddings_memory_owner
    FOREIGN KEY (memory_id, user_id) REFERENCES memories(id, user_id) ON DELETE CASCADE;
CREATE INDEX memory_embeddings_user ON memory_embeddings (user_id);

-- Consentimento vinculado a versão de política; cada captura referencia o consentimento.
CREATE INDEX consents_user_purpose ON consents (user_id, purpose, policy_version);
ALTER TABLE capture_sessions ADD COLUMN consent_id UUID;
ALTER TABLE capture_sessions
  ADD CONSTRAINT capture_sessions_consent_owner
  FOREIGN KEY (consent_id, user_id) REFERENCES consents(id, user_id);
