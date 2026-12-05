import { ALLOWED_AUDIO_MIME, CONSENT_POLICY_VERSION_RE, MAX_UPLOAD_BYTES } from './limits';
import { backoffMs } from './backoff';
import { ApiCallError, type CapturesApi } from './capturesApi';

/**
 * Fila de upload persistente e pura (I/O injetado). Etapas idempotentes por item:
 * create → upload-url → PUT assinado → complete. Cada transição é persistida antes da próxima,
 * então reinício do app retoma da última etapa concluída. Nunca apaga o áudio local antes do `complete`.
 */
export type ItemStep = 'pending_create' | 'pending_upload' | 'pending_complete' | 'done' | 'failed';

export interface QueueItem {
  /** Missing only for legacy recordings, which must never be assigned automatically. */
  ownerId?: string;
  localId: string;
  fileUri: string;
  mime: (typeof ALLOWED_AUDIO_MIME)[number];
  durationMs: number;
  consentPolicyVersion: string;
  locale: string;
  createdAt: number;
  step: ItemStep;
  captureId: string | null;
  sizeBytes: number | null;
  checksumSha256: string | null;
  attempts: number;
  nextAttemptAt: number;
  /** Apenas código de erro (sem conteúdo pessoal). */
  lastErrorCode: string | null;
}

export interface QueueStore {
  load(): Promise<QueueItem[]>;
  save(items: QueueItem[]): Promise<void>;
}

export interface LocalFiles {
  stat(uri: string): Promise<{ exists: boolean; sizeBytes: number }>;
  sha256Hex(uri: string): Promise<string>;
  /** PUT binário para a URL assinada; retorna status HTTP (0 = falha de rede). */
  put(uri: string, url: string, mime: string): Promise<number>;
  remove(uri: string): Promise<void>;
}

export interface QueueDeps {
  getUserId?: () => string | null;
  apiForUser?: (ownerId: string) => CapturesApi;
  store: QueueStore;
  api: CapturesApi;
  files: LocalFiles;
  now: () => number;
  isOnline: () => Promise<boolean>;
  rand?: () => number;
  maxAttempts?: number;
}

export type ProcessResult = 'idle' | 'offline' | 'auth_required' | 'progressed';

export class UploadQueue {
  private items: QueueItem[] = [];
  private loaded = false;
  private running: Promise<ProcessResult> | null = null;
  private listeners = new Set<(items: readonly QueueItem[]) => void>();

  constructor(private readonly d: QueueDeps) {}

  subscribe(fn: (items: readonly QueueItem[]) => void): () => void {
    this.listeners.add(fn);
    fn(this.items);
    return () => this.listeners.delete(fn);
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.items = await this.d.store.load();
    this.loaded = true;
    this.emit();
  }

  snapshot(): readonly QueueItem[] {
    return this.items;
  }

  async enqueue(input: Pick<QueueItem, 'localId' | 'fileUri' | 'mime' | 'durationMs' | 'consentPolicyVersion' | 'locale' | 'ownerId'>): Promise<void> {
    await this.init();
    if (!CONSENT_POLICY_VERSION_RE.test(input.consentPolicyVersion)) throw new Error('invalid_consent_version');
    if (this.items.some((i) => i.localId === input.localId)) { await this.persist(); return; }
    const now = this.d.now();
    this.items = [
      ...this.items,
      { ...input, createdAt: now, step: 'pending_create', captureId: null, sizeBytes: null, checksumSha256: null, attempts: 0, nextAttemptAt: now, lastErrorCode: null },
    ];
    await this.persist();
  }

  /** Reenfileira manualmente um item falho (ação do usuário). */
  async retry(localId: string): Promise<void> {
    await this.update(localId, (i) => ({ ...i, step: i.step === 'failed' ? (i.captureId ? 'pending_upload' : 'pending_create') : i.step, attempts: 0, nextAttemptAt: this.d.now(), lastErrorCode: null }));
  }

  /** Processa todos os itens elegíveis; chamadas concorrentes compartilham a mesma execução. */
  process(): Promise<ProcessResult> {
    if (!this.running) this.running = this.run().finally(() => (this.running = null));
    return this.running;
  }

  /** Próximo instante em que vale reprocessar (para agendar timer), ou null. */
  nextWakeAt(): number | null {
    const pending = this.items.filter((i) => i.step !== 'done' && i.step !== 'failed');
    return pending.length ? Math.min(...pending.map((i) => i.nextAttemptAt)) : null;
  }

  private async run(): Promise<ProcessResult> {
    await this.init();
    if (!(await this.d.isOnline())) return 'offline';
    let progressed = false;
    let needsAuth = false;
    for (const item of [...this.items]) {
      if (item.step === 'done' || item.step === 'failed' || item.nextAttemptAt > this.d.now()) continue;
      if (this.d.getUserId && (!item.ownerId || item.ownerId !== this.d.getUserId())) { needsAuth = true; continue; }
      const r = await this.advance(item.localId);
      if (r === 'auth_required') return 'auth_required';
      progressed = true;
    }
    await this.prune();
    return progressed ? 'progressed' : needsAuth ? 'auth_required' : 'idle';
  }

  private async advance(localId: string): Promise<'ok' | 'auth_required'> {
    for (;;) {
      const item = this.items.find((i) => i.localId === localId);
      if (!item || item.step === 'done' || item.step === 'failed') return 'ok';
      if (this.d.getUserId && (!item.ownerId || item.ownerId !== this.d.getUserId())) return 'auth_required';
      try {
        await this.step(item);
      } catch (e) {
        const err = e instanceof ApiCallError ? e : new ApiCallError(0, 'local_error');
        if (err.status === 401) {
          await this.update(localId, (i) => ({ ...i, lastErrorCode: err.code }));
          return 'auth_required';
        }
        const max = this.d.maxAttempts ?? 12;
        await this.update(localId, (i) => {
          const attempts = i.attempts + 1;
          const permanent = !err.transient || attempts >= max;
          return {
            ...i,
            attempts,
            lastErrorCode: err.code,
            step: permanent ? 'failed' : i.step,
            nextAttemptAt: this.d.now() + backoffMs(attempts, { rand: this.d.rand }),
          };
        });
        return 'ok';
      }
    }
  }

  private async step(item: QueueItem): Promise<void> {
    const { files } = this.d;
    const api = item.ownerId && this.d.apiForUser ? this.d.apiForUser(item.ownerId) : this.d.api;
    switch (item.step) {
      case 'pending_create': {
        const st = await files.stat(item.fileUri);
        if (!st.exists) throw new ApiCallError(410, 'local_file_missing');
        if (st.sizeBytes <= 0 || st.sizeBytes > MAX_UPLOAD_BYTES) throw new ApiCallError(413, 'local_file_size');
        const checksumSha256 = item.checksumSha256 ?? (await files.sha256Hex(item.fileUri));
        // Persistimos o checksum antes de criar para não recalcular após falha.
        await this.update(item.localId, (i) => ({ ...i, sizeBytes: st.sizeBytes, checksumSha256 }));
        const c = await api.create({ source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: item.consentPolicyVersion, locale: item.locale });
        await this.update(item.localId, (i) => ({ ...i, captureId: c.id, step: 'pending_upload', attempts: 0 }));
        return;
      }
      case 'pending_upload': {
        if (!item.captureId || item.sizeBytes === null || !item.checksumSha256) throw new ApiCallError(400, 'corrupt_item');
        // URL assinada expira em 5 min: sempre pedir nova a cada tentativa.
        const { uploadUrl } = await api.uploadUrl(item.captureId, { mime: item.mime, sizeBytes: item.sizeBytes, checksumSha256: item.checksumSha256 });
        const status = await files.put(item.fileUri, uploadUrl, item.mime);
        if (status < 200 || status >= 300) throw new ApiCallError(status === 403 ? 503 : status, 'put_failed');
        await this.update(item.localId, (i) => ({ ...i, step: 'pending_complete', attempts: 0 }));
        return;
      }
      case 'pending_complete': {
        if (!item.captureId) throw new ApiCallError(400, 'corrupt_item');
        try {
          await api.complete(item.captureId);
        } catch (e) {
          // Se o app caiu depois de um complete bem-sucedido, o servidor responde invalid_state: confirmamos via GET.
          if (e instanceof ApiCallError && e.code === 'invalid_state') {
            const c = await api.get(item.captureId);
            if (c.status === 'created' || c.status === 'uploading') throw new ApiCallError(503, 'complete_retry');
          } else if (e instanceof ApiCallError && e.code === 'upload_missing') {
            await this.update(item.localId, (i) => ({ ...i, step: 'pending_upload' }));
            throw new ApiCallError(503, 'upload_missing');
          } else throw e;
        }
        await this.update(item.localId, (i) => ({ ...i, step: 'done', lastErrorCode: null }));
        await files.remove(item.fileUri).catch(() => undefined);
        return;
      }
      default:
        return;
    }
  }

  /** Remove itens concluídos (arquivo local já apagado). Falhos ficam visíveis ao usuário. */
  private async prune(): Promise<void> {
    if (this.items.some((i) => i.step === 'done')) {
      this.items = this.items.filter((i) => i.step !== 'done');
      await this.persist();
    }
  }

  private async update(localId: string, fn: (i: QueueItem) => QueueItem): Promise<void> {
    this.items = this.items.map((i) => (i.localId === localId ? fn(i) : i));
    await this.persist();
  }

  private async persist(): Promise<void> {
    await this.d.store.save(this.items);
    this.emit();
  }

  private emit(): void {
    for (const l of this.listeners) l(this.items);
  }
}
