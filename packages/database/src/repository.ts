import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

export type CaptureStatus = 'created' | 'uploading' | 'queued' | 'processing' | 'ready' | 'failed';
export interface CaptureRow {
  id: string;
  userId: string;
  source: 'audio_session' | 'text_note';
  status: CaptureStatus;
  locale: string;
  createdAt: Date;
}
export interface SegmentRow {
  id: string;
  sessionId: string;
  startMs: number;
  endMs: number;
  text: string;
}
export interface MemoryRow {
  version?: number;
  id: string;
  userId: string;
  type: 'episodic' | 'semantic' | 'fact' | 'decision' | 'task' | 'preference';
  content: string;
  confidence: number;
  status: 'candidate' | 'confirmed' | 'hidden';
  createdAt: Date;
  evidence: { sessionId: string; segmentId: string | null; quote: string }[];
}
export interface MediaAssetRow {
  sessionId: string;
  objectKey: string;
  mime: string;
  sizeBytes: number;
  checksumSha256: string;
  status: 'pending' | 'verified' | 'rejected';
}
export interface NewCapture {
  source: CaptureRow['source'];
  locale: string;
  consentPolicyVersion: string;
}
export type NewMemory = Omit<MemoryRow, 'id' | 'userId' | 'createdAt' | 'status'>;
export interface TaskRow {
  id: string; userId: string; memoryId: string; title: string; done: boolean; dueAt: Date | null; createdAt: Date;
}
export interface CaptureResult {
  segments: Omit<SegmentRow, 'id' | 'sessionId'>[];
  memories: { type: MemoryRow['type']; content: string; confidence: number; segmentIndex: number }[];
}

/**
 * Repositório tenant-scoped: TODO método recebe userId (derivado do JWT no servidor)
 * e filtra por ele. Não existe método que leia dados sem userId.
 */
export interface MemoraRepository {
  createNote(userId: string, content: string): Promise<MemoryRow>;
  updateMemory(userId: string, id: string, content: string, version: number): Promise<MemoryRow | null>;
  deleteMemory(userId: string, id: string): Promise<boolean>;
  listTasks(userId: string): Promise<TaskRow[]>;
  confirmTask(userId: string, memoryId: string): Promise<TaskRow | null>;
  updateTask(userId: string, id: string, patch: { done?: boolean; dueAt?: Date | null }): Promise<TaskRow | null>;
  listCaptures(userId: string): Promise<CaptureRow[]>;
  commitCapture(userId: string, id: string, result: CaptureResult): Promise<void>;
  ensureUser(userId: string): Promise<void>;
  /** Registra o consentimento (purpose=capture, versão da política) e a captura vinculada. */
  createCapture(userId: string, input: NewCapture): Promise<CaptureRow>;
  upsertMediaAsset(userId: string, a: Omit<MediaAssetRow, 'status'>): Promise<void>;
  getMediaAsset(userId: string, sessionId: string): Promise<MediaAssetRow | null>;
  setMediaStatus(userId: string, sessionId: string, status: MediaAssetRow['status']): Promise<void>;
  getCapture(userId: string, id: string): Promise<CaptureRow | null>;
  setCaptureStatus(userId: string, id: string, status: CaptureStatus): Promise<void>;
  addSegments(userId: string, sessionId: string, segs: Omit<SegmentRow, 'id' | 'sessionId'>[]): Promise<SegmentRow[]>;
  listSegments(userId: string, sessionId: string): Promise<SegmentRow[]>;
  addMemories(userId: string, mems: NewMemory[]): Promise<MemoryRow[]>;
  listMemories(userId: string): Promise<MemoryRow[]>;
  searchMemories(userId: string, query: string, limit: number): Promise<MemoryRow[]>;
  /** Exclui a captura e propaga para segmentos, evidências e memórias derivadas sem outra evidência. */
  /** Retorna as chaves de objeto a remover do storage (null se não encontrada/sem permissão). */
  deleteCapture(userId: string, id: string): Promise<{ objectKeys: string[] } | null>;
}

const tokenize = (s: string): string[] =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);

export class InMemoryRepository implements MemoraRepository {
  private tasks = new Map<string, TaskRow>();
  private users = new Set<string>();
  private captures = new Map<string, CaptureRow>();
  private segments = new Map<string, SegmentRow & { userId: string }>();
  private memories = new Map<string, MemoryRow>();
  private media = new Map<string, MediaAssetRow & { userId: string }>();
  readonly consents: { userId: string; purpose: string; policyVersion: string }[] = [];

  async listCaptures(userId: string) { return [...this.captures.values()].filter((c) => c.userId === userId); }
  async createNote(userId: string, content: string) {
    const c = await this.createCapture(userId, { source: 'text_note', locale: 'pt-BR', consentPolicyVersion: 'note-v1' });
    const [s] = await this.addSegments(userId, c.id, [{ startMs: 0, endMs: 0, text: content }]);
    const [m] = await this.addMemories(userId, [{ type: 'semantic', content, confidence: 1, evidence: [{ sessionId: c.id, segmentId: s!.id, quote: content }] }]);
    m!.status = 'confirmed'; m!.version = 1;
    await this.setCaptureStatus(userId, c.id, 'ready');
    return m!;
  }
  async updateMemory(userId: string, id: string, content: string, version: number) {
    const m = this.memories.get(id);
    if (!m || m.userId !== userId || (m.version ?? 1) !== version) return null;
    m.content = content; m.version = version + 1; m.status = 'confirmed';
    // The original quote remains evidence; a correction never rewrites audio history.
    for (const t of this.tasks.values()) if (t.userId === userId && t.memoryId === id) this.tasks.delete(t.id);
    return { ...m };
  }
  async deleteMemory(userId: string, id: string) {
    const m = this.memories.get(id);
    if (!m || m.userId !== userId) return false;
    this.memories.delete(id);
    for (const t of this.tasks.values()) if (t.userId === userId && t.memoryId === id) this.tasks.delete(t.id);
    for (const e of m.evidence) {
      const stillReferenced = [...this.memories.values()].some((other) => other.userId === userId && other.evidence.some((source) => source.sessionId === e.sessionId));
      if (!stillReferenced && this.captures.get(e.sessionId)?.source === 'text_note') {
        this.captures.delete(e.sessionId);
        for (const [key, s] of this.segments) if (s.sessionId === e.sessionId && s.userId === userId) this.segments.delete(key);
      }
    }
    return true;
  }
  async listTasks(userId: string) { return [...this.tasks.values()].filter((t) => t.userId === userId).map((t) => ({ ...t })); }
  async confirmTask(userId: string, memoryId: string) {
    const m = this.memories.get(memoryId);
    if (!m || m.userId !== userId || m.status === 'hidden') return null;
    const old = [...this.tasks.values()].find((t) => t.userId === userId && t.memoryId === memoryId);
    if (old) return { ...old };
    const task: TaskRow = { id: randomUUID(), userId, memoryId, title: m.content, done: false, dueAt: null, createdAt: new Date() };
    this.tasks.set(task.id, task); return { ...task };
  }
  async updateTask(userId: string, id: string, patch: { done?: boolean; dueAt?: Date | null }) {
    const t = this.tasks.get(id);
    if (!t || t.userId !== userId) return null;
    Object.assign(t, patch); return { ...t };
  }
  async commitCapture(userId: string, id: string, result: CaptureResult) {
    const c = this.captures.get(id);
    if (!c || c.userId !== userId) throw new Error('capture not found');
    if (c.status === 'ready') return;
    if (result.memories.some((m) => !result.segments[m.segmentIndex])) throw new Error('invalid segment');
    // No await between the existence check and publication: atomic in the test repository.
    const segs = result.segments.map((s) => ({ ...s, id: randomUUID(), sessionId: id, userId }));
    for (const s of segs) this.segments.set(s.id, s);
    for (const m of result.memories) {
      const s = segs[m.segmentIndex]; if (!s) throw new Error('invalid segment');
      const row: MemoryRow = { id: randomUUID(), userId, type: m.type, content: m.content, confidence: m.confidence, status: 'candidate', createdAt: new Date(), version: 1, evidence: [{ sessionId: id, segmentId: s.id, quote: s.text }] };
      this.memories.set(row.id, row);
    }
    c.status = 'ready';
  }

  async ensureUser(userId: string): Promise<void> {
    this.users.add(userId);
  }
  async createCapture(userId: string, input: NewCapture) {
    this.consents.push({ userId, purpose: 'capture', policyVersion: input.consentPolicyVersion });
    const row: CaptureRow = {
      id: randomUUID(),
      userId,
      status: 'created',
      createdAt: new Date(),
      source: input.source,
      locale: input.locale,
    };
    this.captures.set(row.id, row);
    return { ...row };
  }
  async getCapture(userId: string, id: string) {
    const c = this.captures.get(id);
    return c && c.userId === userId ? { ...c } : null;
  }
  async setCaptureStatus(userId: string, id: string, status: CaptureStatus) {
    const c = this.captures.get(id);
    if (c && c.userId === userId && c.status !== 'ready') c.status = status;
  }
  async upsertMediaAsset(userId: string, a: Omit<MediaAssetRow, 'status'>) {
    if (!(await this.getCapture(userId, a.sessionId))) throw new Error('capture not found');
    this.media.set(a.sessionId, { ...a, userId, status: 'pending' });
  }
  async getMediaAsset(userId: string, sessionId: string) {
    const m = this.media.get(sessionId);
    if (!m || m.userId !== userId) return null;
    const { userId: _u, ...rest } = m;
    return rest;
  }
  async setMediaStatus(userId: string, sessionId: string, status: MediaAssetRow['status']) {
    const m = this.media.get(sessionId);
    if (m && m.userId === userId) m.status = status;
  }
  async addSegments(userId: string, sessionId: string, segs: Omit<SegmentRow, 'id' | 'sessionId'>[]) {
    if (!(await this.getCapture(userId, sessionId))) throw new Error('capture not found');
    return segs.map((s) => {
      const row = { ...s, id: randomUUID(), sessionId, userId };
      this.segments.set(row.id, row);
      return { id: row.id, sessionId, startMs: s.startMs, endMs: s.endMs, text: s.text };
    });
  }
  async listSegments(userId: string, sessionId: string) {
    return [...this.segments.values()]
      .filter((s) => s.userId === userId && s.sessionId === sessionId)
      .sort((a, b) => a.startMs - b.startMs)
      .map(({ userId: _u, ...s }) => s);
  }
  async addMemories(userId: string, mems: NewMemory[]) {
    return mems.map((m) => {
      const row: MemoryRow = { ...m, id: randomUUID(), userId, status: 'candidate', createdAt: new Date() };
      this.memories.set(row.id, row);
      return row;
    });
  }
  async listMemories(userId: string) {
    return [...this.memories.values()].filter((m) => m.userId === userId);
  }
  async searchMemories(userId: string, query: string, limit: number) {
    const q = new Set(tokenize(query));
    return (await this.listMemories(userId))
      .filter((m) => m.status !== 'hidden')
      .map((m) => ({ m, score: tokenize(m.content).filter((t) => q.has(t)).length }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.m);
  }
  async deleteCapture(userId: string, id: string) {
    const c = this.captures.get(id);
    if (!c || c.userId !== userId) return null;
    const objectKeys = [this.media.get(id)?.objectKey].filter((k): k is string => !!k);
    this.media.delete(id);
    this.captures.delete(id);
    for (const [k, s] of this.segments) if (s.sessionId === id) this.segments.delete(k);
    for (const [k, m] of this.memories) {
      if (m.userId !== userId) continue;
      m.evidence = m.evidence.filter((e) => e.sessionId !== id);
      if (m.evidence.length === 0) { this.memories.delete(k); for (const t of this.tasks.values()) if (t.memoryId === k && t.userId === userId) this.tasks.delete(t.id); }
    }
    return { objectKeys };
  }
}

type Row = Record<string, unknown>;
const toCapture = (r: Row): CaptureRow => ({
  id: r.id as string,
  userId: r.user_id as string,
  source: r.source as CaptureRow['source'],
  status: r.status as CaptureStatus,
  locale: r.locale as string,
  createdAt: r.created_at as Date,
});

export class PostgresRepository implements MemoraRepository {
  constructor(private readonly pool: Pool) {}

  async listCaptures(userId: string) {
    const r = await this.pool.query('SELECT * FROM capture_sessions WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100', [userId]);
    return r.rows.map((r: Row) => toCapture(r));
  }
  async createNote(userId: string, content: string) {
    const db = await this.pool.connect();
    const id = randomUUID(), sessionId = randomUUID(), segmentId = randomUUID();
    try {
      await db.query('BEGIN');
      await db.query('INSERT INTO users(id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
      await db.query("WITH consent AS (INSERT INTO consents(user_id,purpose,policy_version) VALUES ($2,'capture','note-v1') RETURNING id) INSERT INTO capture_sessions(id,user_id,source,status,locale,consent_acknowledged_at,consent_id) SELECT $1,$2,'text_note','ready','pt-BR',now(),consent.id FROM consent", [sessionId, userId]);
      await db.query('INSERT INTO transcript_segments(id,session_id,user_id,start_ms,end_ms,text) VALUES ($1,$2,$3,0,0,$4)', [segmentId, sessionId, userId, content]);
      await db.query("INSERT INTO memories(id,user_id,type,content,confidence,status) VALUES ($1,$2,'semantic',$3,1,'confirmed')", [id, userId, content]);
      await db.query('INSERT INTO memory_evidence(memory_id,user_id,session_id,segment_id,quote_span) VALUES ($1,$2,$3,$4,$5)', [id, userId, sessionId, segmentId, content]);
      await db.query('COMMIT');
    } catch (e) { await db.query('ROLLBACK'); throw e; } finally { db.release(); }
    return (await this.listMemories(userId)).find((m) => m.id === id)!;
  }
  async updateMemory(userId: string, id: string, content: string, version: number) {
    const db = await this.pool.connect();
    try {
      await db.query('BEGIN');
      const changed = await db.query("UPDATE memories SET content=$3,version=version+1,status='confirmed',updated_at=now() WHERE id=$1 AND user_id=$2 AND version=$4 RETURNING id", [id, userId, content, version]);
      if (!changed.rowCount) { await db.query('ROLLBACK'); return null; }
      await db.query('DELETE FROM memory_embeddings WHERE memory_id=$1 AND user_id=$2', [id, userId]);
      await db.query('DELETE FROM tasks WHERE memory_id=$1 AND user_id=$2', [id, userId]);
      await db.query("INSERT INTO audit_events(actor,operation,target_type,target_id,redacted_metadata) VALUES ($1,'memory.correct','memory',$2,jsonb_build_object('version',$3::integer))", [userId, id, version + 1]);
      await db.query('COMMIT');
    } catch (e) { await db.query('ROLLBACK'); throw e; } finally { db.release(); }
    return (await this.listMemories(userId)).find((m) => m.id === id) ?? null;
  }
  async deleteMemory(userId: string, id: string) {
    const db = await this.pool.connect();
    try {
      await db.query('BEGIN');
      const notes = await db.query("SELECT c.id FROM capture_sessions c JOIN memory_evidence e ON e.session_id=c.id AND e.user_id=c.user_id WHERE e.memory_id=$1 AND c.user_id=$2 AND c.source='text_note'", [id, userId]);
      const r = await db.query('DELETE FROM memories WHERE id=$1 AND user_id=$2', [id, userId]);
      for (const n of notes.rows as { id: string }[]) await db.query('DELETE FROM capture_sessions WHERE id=$1 AND user_id=$2 AND NOT EXISTS (SELECT 1 FROM memory_evidence WHERE session_id=$1 AND user_id=$2)', [n.id, userId]);
      await db.query('COMMIT'); return !!r.rowCount;
    } catch (e) { await db.query('ROLLBACK'); throw e; } finally { db.release(); }
  }
  private toTask(r: Row): TaskRow {
    return { id: r.id as string, userId: r.user_id as string, memoryId: r.memory_id as string, title: r.title as string, done: r.done as boolean, dueAt: r.due_at as Date | null, createdAt: r.created_at as Date };
  }
  async listTasks(userId: string) {
    return (await this.pool.query('SELECT * FROM tasks WHERE user_id=$1 ORDER BY created_at DESC', [userId])).rows.map((r: Row) => this.toTask(r));
  }
  async confirmTask(userId: string, memoryId: string) {
    const r = await this.pool.query("INSERT INTO tasks(user_id,memory_id,title) SELECT user_id,id,content FROM memories WHERE id=$1 AND user_id=$2 AND status<>'hidden' ON CONFLICT(user_id,memory_id) DO UPDATE SET memory_id=EXCLUDED.memory_id RETURNING *", [memoryId, userId]);
    return r.rows[0] ? this.toTask(r.rows[0] as Row) : null;
  }
  async updateTask(userId: string, id: string, patch: { done?: boolean; dueAt?: Date | null }) {
    const r = await this.pool.query('UPDATE tasks SET done=COALESCE($3,done),due_at=CASE WHEN $4 THEN $5::timestamptz ELSE due_at END WHERE id=$1 AND user_id=$2 RETURNING *', [id, userId, patch.done ?? null, patch.dueAt !== undefined, patch.dueAt ?? null]);
    return r.rows[0] ? this.toTask(r.rows[0] as Row) : null;
  }
  async commitCapture(userId: string, id: string, result: CaptureResult) {
    const db = await this.pool.connect();
    try {
      await db.query('BEGIN');
      const c = await db.query('SELECT status FROM capture_sessions WHERE id=$1 AND user_id=$2 FOR UPDATE', [id, userId]);
      if (!c.rows[0]) throw new Error('capture not found');
      if ((c.rows[0] as Row).status === 'ready') { await db.query('COMMIT'); return; }
      const segmentIds: string[] = [];
      for (const s of result.segments) {
        const segmentId = randomUUID(); segmentIds.push(segmentId);
        await db.query('INSERT INTO transcript_segments(id,session_id,user_id,start_ms,end_ms,text) VALUES ($1,$2,$3,$4,$5,$6)', [segmentId, id, userId, s.startMs, s.endMs, s.text]);
      }
      for (const m of result.memories) {
        const s = result.segments[m.segmentIndex], segmentId = segmentIds[m.segmentIndex];
        if (!s || !segmentId) throw new Error('invalid segment');
        const memoryId = randomUUID();
        await db.query('INSERT INTO memories(id,user_id,type,content,confidence) VALUES ($1,$2,$3,$4,$5)', [memoryId, userId, m.type, m.content, m.confidence]);
        await db.query('INSERT INTO memory_evidence(memory_id,user_id,session_id,segment_id,quote_span) VALUES ($1,$2,$3,$4,$5)', [memoryId, userId, id, segmentId, s.text]);
      }
      await db.query("UPDATE capture_sessions SET status='ready',updated_at=now() WHERE id=$1 AND user_id=$2", [id, userId]);
      await db.query('COMMIT');
    } catch (e) { await db.query('ROLLBACK'); throw e; } finally { db.release(); }
  }

  async ensureUser(userId: string) {
    await this.pool.query('INSERT INTO users(id) VALUES ($1) ON CONFLICT (id) DO NOTHING', [userId]);
  }
  async createCapture(userId: string, input: NewCapture) {
    const r = await this.pool.query(
      `WITH c AS (
         INSERT INTO consents(user_id, purpose, policy_version) VALUES ($1, 'capture', $4) RETURNING id
       )
       INSERT INTO capture_sessions(user_id, source, status, locale, consent_acknowledged_at, consent_id)
       SELECT $1, $2, 'created', $3, now(), c.id FROM c RETURNING *`,
      [userId, input.source, input.locale, input.consentPolicyVersion],
    );
    return toCapture(r.rows[0] as Row);
  }
  async upsertMediaAsset(userId: string, a: Omit<MediaAssetRow, 'status'>) {
    const r = await this.pool.query(
      `INSERT INTO media_assets(session_id, user_id, object_key, mime, size_bytes, checksum_sha256)
       SELECT $1, $2, $3, $4, $5, $6 WHERE EXISTS (SELECT 1 FROM capture_sessions WHERE id=$1 AND user_id=$2)
       ON CONFLICT (session_id) DO UPDATE SET mime=EXCLUDED.mime, size_bytes=EXCLUDED.size_bytes,
         checksum_sha256=EXCLUDED.checksum_sha256, status='pending', verified_at=NULL
       WHERE media_assets.user_id = EXCLUDED.user_id`,
      [a.sessionId, userId, a.objectKey, a.mime, a.sizeBytes, a.checksumSha256],
    );
    if (r.rowCount === 0) throw new Error('capture not found');
  }
  async getMediaAsset(userId: string, sessionId: string) {
    const r = await this.pool.query('SELECT * FROM media_assets WHERE session_id=$1 AND user_id=$2', [sessionId, userId]);
    const x = r.rows[0] as Row | undefined;
    if (!x) return null;
    return {
      sessionId,
      objectKey: x.object_key as string,
      mime: x.mime as string,
      sizeBytes: Number(x.size_bytes),
      checksumSha256: x.checksum_sha256 as string,
      status: x.status as MediaAssetRow['status'],
    };
  }
  async setMediaStatus(userId: string, sessionId: string, status: MediaAssetRow['status']) {
    await this.pool.query(
      `UPDATE media_assets SET status=$3, verified_at = CASE WHEN $3='verified' THEN now() ELSE verified_at END
       WHERE session_id=$1 AND user_id=$2`,
      [sessionId, userId, status],
    );
  }
  async getCapture(userId: string, id: string) {
    const r = await this.pool.query('SELECT * FROM capture_sessions WHERE id=$1 AND user_id=$2', [id, userId]);
    return r.rows[0] ? toCapture(r.rows[0] as Row) : null;
  }
  async setCaptureStatus(userId: string, id: string, status: CaptureStatus) {
    await this.pool.query(
      "UPDATE capture_sessions SET status=$3, updated_at=now() WHERE id=$1 AND user_id=$2 AND status <> 'ready'",
      [id, userId, status],
    );
  }
  async addSegments(userId: string, sessionId: string, segs: Omit<SegmentRow, 'id' | 'sessionId'>[]) {
    if (!(await this.getCapture(userId, sessionId))) throw new Error('capture not found');
    const out: SegmentRow[] = [];
    for (const s of segs) {
      const r = await this.pool.query(
        `INSERT INTO transcript_segments(session_id,user_id,start_ms,end_ms,text) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [sessionId, userId, s.startMs, s.endMs, s.text],
      );
      out.push({ id: (r.rows[0] as Row).id as string, sessionId, ...s });
    }
    return out;
  }
  async listSegments(userId: string, sessionId: string) {
    const r = await this.pool.query(
      'SELECT id, session_id, start_ms, end_ms, text FROM transcript_segments WHERE user_id=$1 AND session_id=$2 ORDER BY start_ms',
      [userId, sessionId],
    );
    return r.rows.map((x: Row) => ({
      id: x.id as string,
      sessionId: x.session_id as string,
      startMs: x.start_ms as number,
      endMs: x.end_ms as number,
      text: x.text as string,
    }));
  }
  async addMemories(userId: string, mems: NewMemory[]) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const ids: string[] = [];
      for (const m of mems) {
        const r = await client.query(
          'INSERT INTO memories(user_id,type,content,confidence) VALUES ($1,$2,$3,$4) RETURNING id',
          [userId, m.type, m.content, m.confidence],
        );
        const id = (r.rows[0] as Row).id as string;
        ids.push(id);
        for (const e of m.evidence) {
          await client.query(
            'INSERT INTO memory_evidence(memory_id,user_id,session_id,segment_id,quote_span) VALUES ($1,$2,$3,$4,$5)',
            [id, userId, e.sessionId, e.segmentId, e.quote],
          );
        }
      }
      await client.query('COMMIT');
      const all = await this.listMemories(userId);
      return all.filter((m) => ids.includes(m.id));
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
  private async hydrate(rows: Row[]): Promise<MemoryRow[]> {
    if (rows.length === 0) return [];
    const ev = await this.pool.query(
      'SELECT memory_id, session_id, segment_id, quote_span FROM memory_evidence WHERE user_id = $2 AND memory_id = ANY($1::uuid[])',
      [rows.map((r) => r.id), rows[0]?.user_id],
    );
    return rows.map((r) => ({
      id: r.id as string,
      userId: r.user_id as string,
      type: r.type as MemoryRow['type'],
      content: r.content as string,
      confidence: Number(r.confidence),
      status: r.status as MemoryRow['status'],
      createdAt: r.created_at as Date,
      version: Number(r.version),
      evidence: ev.rows
        .filter((e: Row) => e.memory_id === r.id)
        .map((e: Row) => ({
          sessionId: e.session_id as string,
          segmentId: (e.segment_id as string | null) ?? null,
          quote: e.quote_span as string,
        })),
    }));
  }
  async listMemories(userId: string) {
    const r = await this.pool.query('SELECT * FROM memories WHERE user_id=$1 ORDER BY created_at DESC', [userId]);
    return this.hydrate(r.rows as Row[]);
  }
  async searchMemories(userId: string, query: string, limit: number) {
    const r = await this.pool.query(
      `SELECT *, ts_rank(to_tsvector('portuguese', content), q) AS rank
       FROM memories, (SELECT regexp_replace(plainto_tsquery('portuguese', $2)::text, ' & ', ' | ', 'g')::tsquery AS q) query
       WHERE user_id=$1 AND status <> 'hidden' AND to_tsvector('portuguese', content) @@ q
       ORDER BY rank DESC LIMIT $3`,
      [userId, query, limit],
    );
    return this.hydrate(r.rows as Row[]);
  }
  async deleteCapture(userId: string, id: string) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const keys = await client.query('SELECT object_key FROM media_assets WHERE session_id=$1 AND user_id=$2', [id, userId]);
      const del = await client.query('DELETE FROM capture_sessions WHERE id=$1 AND user_id=$2', [id, userId]);
      if ((del.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      await client.query(
        `DELETE FROM memories m WHERE m.user_id=$1
         AND NOT EXISTS (SELECT 1 FROM memory_evidence e WHERE e.memory_id = m.id)`,
        [userId],
      );
      await client.query(
        `INSERT INTO audit_events(actor, operation, target_type, target_id) VALUES ($1,'capture.delete','capture',$2)`,
        [userId, id],
      );
      await client.query('COMMIT');
      return { objectKeys: keys.rows.map((k: Row) => k.object_key as string) };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
}
