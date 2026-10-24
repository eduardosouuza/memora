/** Erros classificados de IA. A mensagem NUNCA contém conteúdo pessoal (transcrição, prompt, resposta). */
export const AI_ERROR_CODES = [
  'TRANSIENT',
  'RATE_LIMITED',
  'TIMEOUT',
  'INVALID_OUTPUT',
  'BUDGET_EXCEEDED',
  'INPUT_REJECTED',
  'AUTH_CONFIG',
  'PERMANENT',
] as const;
export type AiErrorCode = (typeof AI_ERROR_CODES)[number];

const RETRYABLE: ReadonlySet<AiErrorCode> = new Set(['TRANSIENT', 'RATE_LIMITED', 'TIMEOUT', 'INVALID_OUTPUT']);

export class AiError extends Error {
  override readonly name = 'AiError';
  readonly retryable: boolean;
  constructor(
    readonly code: AiErrorCode,
    readonly providerId: string,
    readonly retryAfterMs?: number,
  ) {
    super(`ai_error:${code}:${providerId}`);
    this.retryable = RETRYABLE.has(code);
  }
}

export function isAiError(e: unknown): e is AiError {
  return e instanceof AiError;
}

/** Backoff exponencial com jitter (base 2 s, teto 5 min). `rand` injetável para testes. */
export function backoffDelayMs(attempt: number, rand: () => number = Math.random): number {
  const exp = Math.min(300_000, 2_000 * 2 ** Math.max(0, attempt - 1));
  return Math.round(exp / 2 + (exp / 2) * rand());
}
