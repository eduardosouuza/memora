import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Patch,
  ConflictException,
  ServiceUnavailableException,
  BadRequestException,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { Env } from '@memora/config';
import {
  AssistantQuery,
  CompleteCaptureRequest,
  CreateCaptureRequest,
  UploadUrlRequest,
  NoteInput, MemoryUpdate, ConfirmTask, UpdateTask,
  type AssistantAnswer,
  type Capture,
  type HealthResponse,
  type Memory,
  type MeResponse,
  type UploadUrlResponse,
} from '@memora/contracts';
import type { CaptureRow, MemoraRepository, MemoryRow, TaskRow, PostgresHybridSearch } from '@memora/database';
import type { z } from 'zod';
import { AuthGuard, Principal } from './auth/auth.guard';
import type { AuthPrincipal } from './auth/verifier';
import type { ObjectStorage } from '@memora/ai';
import type { JobQueue } from './infra';
import { ENV, PROBES, QUEUE, REPO, SEARCH, STORAGE } from './tokens';
import { ZodPipe } from './zod.pipe';

export type Probes = Record<string, () => Promise<boolean>>;

@Controller('v1/health')
export class HealthController {
  constructor(@Inject(PROBES) private readonly probes: Probes) {}
  @Get()
  async health(): Promise<HealthResponse> {
    const checks: HealthResponse['checks'] = {};
    for (const [name, probe] of Object.entries(this.probes)) {
      checks[name] = await probe().then((ok) => (ok ? 'up' : 'down')).catch(() => 'down' as const);
    }
    const ok = Object.values(checks).every((c) => c !== 'down');
    return { status: ok ? 'ok' : 'degraded', version: '0.1.0', checks };
  }
}

const toMemory = (m: MemoryRow): Memory => ({
  id: m.id,
  type: m.type,
  content: m.content,
  confidence: m.confidence,
  status: m.status,
  evidence: m.evidence.map((e) => ({ sourceId: e.sessionId, segmentId: e.segmentId, quote: e.quote })),
  createdAt: m.createdAt.toISOString(),
  version: m.version ?? 1,
});
const toTask = (t: TaskRow) => ({ id: t.id, memoryId: t.memoryId, title: t.title, done: t.done, dueAt: t.dueAt?.toISOString() ?? null, createdAt: t.createdAt.toISOString() });

@Controller('v1')
@UseGuards(AuthGuard)
export class V1Controller {
   constructor(
     @Inject(REPO) private readonly repo: MemoraRepository,
     @Inject(QUEUE) private readonly queue: JobQueue,
     @Inject(STORAGE) private readonly storage: ObjectStorage | null,
     @Inject(SEARCH) private readonly search: PostgresHybridSearch | null,
     @Inject(ENV) readonly env: Env,
   ) {}

  @Get('me')
  async me(@Principal() p: AuthPrincipal): Promise<MeResponse> {
    await this.repo.ensureUser(p.userId);
    return { userId: p.userId, locale: 'pt-BR', timezone: 'America/Sao_Paulo' };
  }

  private async capture(p: AuthPrincipal, id: string): Promise<CaptureRow> {
    const c = await this.repo.getCapture(p.userId, id);
    if (!c) throw new NotFoundException({ code: 'not_found' }); // 404 também para captura de outro usuário
    return c;
  }

  @Post('captures')
  async create(
    @Principal() p: AuthPrincipal,
    @Body(new ZodPipe(CreateCaptureRequest))
    body: { source: CaptureRow['source']; locale: string; consentPolicyVersion: string },
  ): Promise<Capture> {
    await this.repo.ensureUser(p.userId);
    const c = await this.repo.createCapture(p.userId, {
      source: body.source,
      locale: body.locale,
      consentPolicyVersion: body.consentPolicyVersion,
    });
    return { id: c.id, status: c.status, source: c.source, createdAt: c.createdAt.toISOString(), segments: [] };
  }

  @Post('captures/:id/upload-url')
  async uploadUrl(
    @Principal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(UploadUrlRequest)) body: UploadUrlRequest,
  ): Promise<UploadUrlResponse> {
    const c = await this.capture(p, id);
    if (!['created', 'uploading'].includes(c.status)) throw new BadRequestException({ code: 'invalid_state' });
    if (!this.storage) throw new ServiceUnavailableException({ code: 'storage_not_configured' });
    if (this.env.STT_PROVIDER === 'openai' && (body.sizeBytes > 24 * 1024 * 1024 || body.mime === 'audio/aac')) throw new BadRequestException({ code: 'stt_audio_limit_or_format' });
    // Chave derivada no servidor (sub do JWT + id da captura); nunca fornecida pelo cliente.
    const objectKey = `users/${encodeURIComponent(p.userId)}/captures/${id}/audio`;
    await this.repo.upsertMediaAsset(p.userId, {
      sessionId: id,
      objectKey,
      mime: body.mime,
      sizeBytes: body.sizeBytes,
      checksumSha256: body.checksumSha256,
    });
    const uploadUrl = await this.storage.presignPut(objectKey, body.mime, body.sizeBytes);
    await this.repo.setCaptureStatus(p.userId, id, 'uploading');
    return { objectKey, uploadUrl, expiresInSeconds: 300 };
  }

  @Post('captures/:id/complete')
  @HttpCode(202)
  async complete(
    @Principal() p: AuthPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(CompleteCaptureRequest)) _body: CompleteCaptureRequest,
  ): Promise<{ status: string }> {
    const c = await this.capture(p, id);
    if (c.status !== 'uploading') throw new BadRequestException({ code: 'invalid_state' });
    const media = await this.repo.getMediaAsset(p.userId, id);
    if (!media || !this.storage) throw new BadRequestException({ code: 'upload_missing' });
    const head = await this.storage.head(media.objectKey);
    if (!head) throw new BadRequestException({ code: 'upload_missing' });
    if (head.sizeBytes !== media.sizeBytes) {
      await this.repo.setMediaStatus(p.userId, id, 'rejected');
      throw new BadRequestException({ code: 'upload_size_mismatch' });
    }
    // Checksum SHA-256 é verificado pelo worker ao ler o objeto (ver docs/adr/0004).
    await this.repo.setCaptureStatus(p.userId, id, 'queued');
    try { await this.queue.enqueue({ userId: p.userId, captureId: id }); }
    catch {
      if ((await this.repo.getCapture(p.userId, id))?.status === 'queued') await this.repo.setCaptureStatus(p.userId, id, 'uploading');
      throw new ServiceUnavailableException({ code: 'processing_unavailable' });
    }
    const after = await this.repo.getCapture(p.userId, id);
    return { status: after?.status ?? 'queued' };
  }

  @Get('captures/:id')
  async get(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string): Promise<Capture> {
    const c = await this.capture(p, id);
    const segs = await this.repo.listSegments(p.userId, id);
    return {
      id: c.id,
      status: c.status,
      source: c.source,
      createdAt: c.createdAt.toISOString(),
      segments: segs.map((s) => ({ id: s.id, startMs: s.startMs, endMs: s.endMs, text: s.text })),
    };
  }

  @Delete('captures/:id')
  @HttpCode(204)
  async remove(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.capture(p, id);
    const media = await this.repo.getMediaAsset(p.userId, id);
    // Keep the database reference on storage failure so DELETE can be retried.
    if (media) {
      if (!this.storage) throw new ServiceUnavailableException({ code: 'storage_not_configured' });
      await this.storage.deleteObject(media.objectKey);
    }
    const r = await this.repo.deleteCapture(p.userId, id);
    if (!r) throw new NotFoundException({ code: 'not_found' });
    // Registros derivados já removidos em transação; agora o objeto bruto no storage.
    // Raw object is already removed; repository deletion propagates to derived records.
  }

  @Get('memories/search')
  async searchMemories(@Principal() p: AuthPrincipal, @Query('q') q: string) {
    if (!this.search) throw new ServiceUnavailableException({ code: 'search_not_configured' });
    await this.repo.ensureUser(p.userId);
    return this.search.answer(p.userId, q ?? '');
  }

  @Get('memories')
  async memories(@Principal() p: AuthPrincipal): Promise<Memory[]> {
    return (await this.repo.listMemories(p.userId)).map(toMemory);
  }

  @Post('captures/:id/retry')
  @HttpCode(202)
  async retry(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    const c = await this.capture(p, id);
    if (c.status !== 'failed') throw new BadRequestException({ code: 'invalid_state' });
    await this.repo.setCaptureStatus(p.userId, id, 'queued');
    try { await this.queue.enqueue({ userId: p.userId, captureId: id }); }
    catch {
      await this.repo.setCaptureStatus(p.userId, id, 'failed');
      throw new ServiceUnavailableException({ code: 'processing_unavailable' });
    }
    return { status: (await this.capture(p, id)).status };
  }

  @Post('notes')
  async note(@Principal() p: AuthPrincipal, @Body(new ZodPipe(NoteInput)) body: z.infer<typeof NoteInput>) {
    await this.repo.ensureUser(p.userId);
    return toMemory(await this.repo.createNote(p.userId, body.content));
  }

  @Get('memories/:id')
  async memory(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    const m = (await this.repo.listMemories(p.userId)).find((m) => m.id === id);
    if (!m) throw new NotFoundException({ code: 'not_found' });
    return toMemory(m);
  }

  @Patch('memories/:id')
  async updateMemory(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(MemoryUpdate)) body: z.infer<typeof MemoryUpdate>) {
    await this.memory(p, id);
    const m = await this.repo.updateMemory(p.userId, id, body.content, body.version);
    if (!m) throw new ConflictException({ code: 'version_conflict' });
    return toMemory(m);
  }

  @Delete('memories/:id')
  @HttpCode(204)
  async deleteMemory(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string) {
    if (!(await this.repo.deleteMemory(p.userId, id))) throw new NotFoundException({ code: 'not_found' });
  }

  @Get('captures')
  async captures(@Principal() p: AuthPrincipal) {
    return (await this.repo.listCaptures(p.userId)).map((c) => ({ id: c.id, status: c.status, source: c.source, createdAt: c.createdAt.toISOString(), segments: [] }));
  }

  @Get('tasks')
  async tasks(@Principal() p: AuthPrincipal) { return (await this.repo.listTasks(p.userId)).map(toTask); }

  @Post('tasks')
  async confirmTask(@Principal() p: AuthPrincipal, @Body(new ZodPipe(ConfirmTask)) body: z.infer<typeof ConfirmTask>) {
    const task = await this.repo.confirmTask(p.userId, body.memoryId);
    if (!task) throw new NotFoundException({ code: 'not_found' });
    return toTask(task);
  }

  @Patch('tasks/:id')
  async updateTask(@Principal() p: AuthPrincipal, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(UpdateTask)) body: z.infer<typeof UpdateTask>) {
    if (body.dueAt && new Date(body.dueAt).getTime() <= Date.now()) throw new BadRequestException({ code: 'future_date_required' });
    const task = await this.repo.updateTask(p.userId, id, { ...(body.done !== undefined ? { done: body.done } : {}), ...(body.dueAt !== undefined ? { dueAt: body.dueAt ? new Date(body.dueAt) : null } : {}) });
    if (!task) throw new NotFoundException({ code: 'not_found' });
    return toTask(task);
  }

  /** F0: resposta extrativa SEM LLM — devolve trechos encontrados, sempre com citações. */
  @Post('assistant/messages')
  async ask(
    @Principal() p: AuthPrincipal,
    @Body(new ZodPipe(AssistantQuery)) body: AssistantQuery,
  ): Promise<AssistantAnswer> {
    const found = (await this.repo.searchMemories(p.userId, body.question, 5)).filter((m) => m.evidence.length > 0);
    if (found.length === 0) {
      return {
        answer: 'Não encontrei nenhuma memória sua sobre isso.',
        citations: [],
        confidence: 0,
        insufficientEvidence: true,
      };
    }
    const citations = await Promise.all(found.flatMap((m) => m.evidence.map(async (e) => {
      const segments = await this.repo.listSegments(p.userId, e.sessionId);
      const segment = segments.find((s) => s.id === e.segmentId);
      return { memoryId: m.id, sourceId: e.sessionId, sessionId: e.sessionId, excerpt: e.quote, ...(segment ? { startMs: segment.startMs, endMs: segment.endMs } : {}) };
    })));
    return {
      answer: `Encontrei ${found.length} registro(s): ` + found.map((m) => `“${m.content}”`).join(' '),
      citations,
      confidence: Math.min(...found.map((m) => m.confidence)),
      insufficientEvidence: false,
    };
  }
}
