import { z } from 'zod';

export const Uuid = z.string().uuid();

/** Formato de erro padrão: nunca contém dados privados. */
export const ApiError = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string(),
  details: z.unknown().optional(),
});
export type ApiError = z.infer<typeof ApiError>;

export const HealthResponse = z.object({
  status: z.enum(['ok', 'degraded']),
  version: z.string(),
  checks: z.record(z.enum(['up', 'down', 'skipped'])),
});
export type HealthResponse = z.infer<typeof HealthResponse>;

export const MeResponse = z.object({ userId: z.string(), locale: z.string(), timezone: z.string() });
export type MeResponse = z.infer<typeof MeResponse>;

export const CaptureStatus = z.enum([
  'created',
  'uploading',
  'queued',
  'processing',
  'ready',
  'failed',
]);
export type CaptureStatus = z.infer<typeof CaptureStatus>;

/** Abertura de sessão: consentimento explícito é obrigatório. Não há user_id: vem do JWT. */
export const CreateCaptureRequest = z.object({
  source: z.enum(['audio_session', 'text_note']),
  consentAcknowledged: z.literal(true, {
    errorMap: () => ({ message: 'consentAcknowledged deve ser true' }),
  }),
  /** Versão da política de consentimento exibida ao usuário; registrada em `consents`. */
  consentPolicyVersion: z.string().regex(/^[a-z0-9.-]{1,32}$/),
  locale: z.string().default('pt-BR'),
});
export type CreateCaptureRequest = z.input<typeof CreateCaptureRequest>;

export const ALLOWED_AUDIO_MIME = ['audio/m4a', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/webm'] as const;
export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;

export const UploadUrlRequest = z.object({
  mime: z.enum(ALLOWED_AUDIO_MIME),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  checksumSha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export type UploadUrlRequest = z.infer<typeof UploadUrlRequest>;

export const UploadUrlResponse = z.object({
  objectKey: z.string(),
  uploadUrl: z.string().url(),
  expiresInSeconds: z.number().int().positive(),
});
export type UploadUrlResponse = z.infer<typeof UploadUrlResponse>;

/** Finalização: a API verifica o objeto enviado ao storage antes de enfileirar. Sem conteúdo no corpo. */
export const CompleteCaptureRequest = z.object({}).strict();
export type CompleteCaptureRequest = z.infer<typeof CompleteCaptureRequest>;

export const TranscriptSegment = z.object({
  id: z.string(),
  startMs: z.number().int().nonnegative(),
  endMs: z.number().int().nonnegative(),
  text: z.string(),
});
export type TranscriptSegment = z.infer<typeof TranscriptSegment>;

export const Capture = z.object({
  id: Uuid,
  status: CaptureStatus,
  source: z.enum(['audio_session', 'text_note']),
  createdAt: z.string().datetime(),
  segments: z.array(TranscriptSegment),
});
export type Capture = z.infer<typeof Capture>;

export const MemoryType = z.enum(['episodic', 'semantic', 'fact', 'decision', 'task', 'preference']);
export const Memory = z.object({
  id: Uuid,
  type: MemoryType,
  content: z.string(),
  confidence: z.number().min(0).max(1),
  status: z.enum(['candidate', 'confirmed', 'hidden']),
  evidence: z.array(
    z.object({ sourceId: z.string(), segmentId: z.string().nullable(), quote: z.string() }),
  ),
  createdAt: z.string().datetime(),
  version: z.number().int().positive().default(1),
});
export type Memory = z.infer<typeof Memory>;

export const AssistantQuery = z.object({ question: z.string().trim().min(1).max(2_000) });
export type AssistantQuery = z.infer<typeof AssistantQuery>;

export const Citation = z.object({
  memoryId: Uuid.optional(),
  sourceId: z.string(),
  sessionId: z.string().optional(),
  startMs: z.number().int().optional(),
  endMs: z.number().int().optional(),
  excerpt: z.string().optional(),
});
export const AssistantAnswer = z.object({
  answer: z.string(),
  citations: z.array(Citation),
  confidence: z.number().min(0).max(1),
  insufficientEvidence: z.boolean(),
});
export type AssistantAnswer = z.infer<typeof AssistantAnswer>;

/** Payload do job: SOMENTE identificadores; nenhum conteúdo privado trafega pela fila. */
export const ProcessCaptureJob = z.object({ captureId: Uuid, userId: z.string().min(1).max(200) }).strict();
export type ProcessCaptureJob = z.infer<typeof ProcessCaptureJob>;
export const PROCESS_CAPTURE_QUEUE = 'capture-processing';
export * from './extraction';

export const NoteInput = z.object({ content: z.string().trim().min(1).max(10000) }).strict();
export const MemoryUpdate = NoteInput.extend({ version: z.number().int().positive() }).strict();
export const Task = z.object({
  id: Uuid, memoryId: Uuid, title: z.string().min(1).max(10000), done: z.boolean(),
  dueAt: z.string().datetime().nullable(), createdAt: z.string().datetime(),
});
export type Task = z.infer<typeof Task>;
export const ConfirmTask = z.object({ memoryId: Uuid, confirmed: z.literal(true) }).strict();
export const UpdateTask = z.object({ done: z.boolean().optional(), dueAt: z.string().datetime().nullable().optional() }).strict()
  .refine((v) => v.done !== undefined || v.dueAt !== undefined, 'Alteração vazia');
