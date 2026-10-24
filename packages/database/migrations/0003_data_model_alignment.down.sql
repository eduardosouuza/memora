DROP TABLE IF EXISTS deletion_jobs, action_requests, devices;
ALTER TABLE memory_evidence DROP CONSTRAINT IF EXISTS memory_evidence_source_owner, DROP COLUMN IF EXISTS source_id;
DROP TABLE IF EXISTS sources;
ALTER TABLE media_assets DROP COLUMN IF EXISTS encryption_key_ref;
DELETE FROM memories WHERE type IN ('fact','decision');
ALTER TABLE memories DROP CONSTRAINT IF EXISTS memories_type_check;
ALTER TABLE memories ADD CONSTRAINT memories_type_check CHECK (type IN ('episodic','semantic','task','preference'));
