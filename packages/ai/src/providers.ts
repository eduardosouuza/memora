import type { z } from 'zod';
import type { BudgetGuard } from './budget';

export interface ProviderMeta {
  readonly id: string;
  readonly version: string;
}

export interface Usage {
  audioMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  embeddedTokens?: number;
}

/** Contexto de chamada: só IDs e controles, nunca conteúdo. */
export interface CallCtx {
  userId: string;
  jobId: string;
  signal?: AbortSignal;
  budget?: BudgetGuard;
}

/** Sem papel 'tool': a extração não oferece function calling ao modelo. */
export interface LlmMessage {
  role: 'system' | 'user';
  content: string;
}

export interface LlmStructuredRequest<T> {
  promptId: string;
  promptVersion: string;
  messages: LlmMessage[];
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  maxOutputTokens: number;
  temperature: 0;
}

export interface LlmProvider extends ProviderMeta {
  generateStructured<T>(req: LlmStructuredRequest<T>, ctx: CallCtx): Promise<{ data: T; usage: Usage }>;
}

export interface EmbeddingProvider extends ProviderMeta {
  readonly model: string;
  readonly dimensions: number;
  embed(texts: string[], ctx: CallCtx): Promise<{ vectors: number[][]; usage: Usage }>;
}

/** Valor gravado em `memory_embeddings.embedding_version`. */
export function embeddingVersion(p: EmbeddingProvider): string {
  return `${p.id}:${p.model}:${p.dimensions}`;
}

/** Estimativa grosseira e determinística de tokens (≈4 chars/token). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
