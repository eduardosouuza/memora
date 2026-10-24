-- Alinhamento com o modelo de dados de MEMORA_PROJECT.md §8 (tabelas base; uso pleno em F1+).
ALTER TABLE memories DROP CONSTRAINT IF EXISTS memories_type_check;
ALTER TABLE memories ADD CONSTRAINT memories_type_check
  CHECK (type IN ('episodic','semantic','fact','decision','task','preference'));

-- Referência ao segredo/chave de criptografia do objeto (KMS), nunca a chave em si.
ALTER TABLE media_assets ADD COLUMN encryption_key_ref TEXT;

CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('capture','note','document','image','integration')),
  capture_session_id UUID,
  external_id TEXT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sources_id_user UNIQUE (id, user_id),
  CONSTRAINT sources_capture_owner FOREIGN KEY (capture_session_id, user_id)
    REFERENCES capture_sessions(id, user_id) ON DELETE CASCADE
);
CREATE INDEX sources_user_created ON sources (user_id, created_at);
CREATE UNIQUE INDEX sources_capture_unique ON sources (capture_session_id) WHERE capture_session_id IS NOT NULL;

-- Evidência passa a poder referenciar a fonte genérica (session_id mantido para capturas).
ALTER TABLE memory_evidence ADD COLUMN source_id UUID;
ALTER TABLE memory_evidence ADD CONSTRAINT memory_evidence_source_owner
  FOREIGN KEY (source_id, user_id) REFERENCES sources(id, user_id) ON DELETE CASCADE;

CREATE TABLE devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('ios','android','web')),
  push_token_encrypted BYTEA, -- criptografia na aplicação: PENDENTE (ver IMPLEMENTATION_STATUS)
  last_seen TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX devices_user ON devices (user_id);

CREATE TABLE action_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tool TEXT NOT NULL,
  args_json JSONB NOT NULL,
  risk TEXT NOT NULL CHECK (risk IN ('low','medium','high')),
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN
    ('proposed','awaiting_approval','queued','executing','succeeded','failed','cancelled','expired')),
  approval_expires_at TIMESTAMPTZ,
  idempotency_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT action_requests_idem UNIQUE (user_id, idempotency_key)
);

CREATE TABLE deletion_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL, -- sem FK: precisa sobreviver à exclusão da conta para auditoria
  scope TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','running','completed','failed')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
