import { AiError } from './errors';
import type { Usage } from './providers';

export interface BudgetLimits {
  maxAudioMs: number;
  maxInputTokens: number;
  maxOutputTokens: number;
  maxEmbeddedTokens: number;
}

/** Limites padrão por job (provisórios — valores reais em aberto, ver design §12). */
export const DEFAULT_JOB_LIMITS: BudgetLimits = {
  maxAudioMs: 2 * 60 * 60 * 1000,
  maxInputTokens: 200_000,
  maxOutputTokens: 20_000,
  maxEmbeddedTokens: 200_000,
};

const KEYS: Record<keyof Usage, keyof BudgetLimits> = {
  audioMs: 'maxAudioMs',
  inputTokens: 'maxInputTokens',
  outputTokens: 'maxOutputTokens',
  embeddedTokens: 'maxEmbeddedTokens',
};

/** Guarda de orçamento por job: `reserve` antes da chamada (estimativa), `commit` depois (uso real). */
export class BudgetGuard {
  private readonly used: Required<Usage> = { audioMs: 0, inputTokens: 0, outputTokens: 0, embeddedTokens: 0 };
  constructor(private readonly limits: BudgetLimits = DEFAULT_JOB_LIMITS) {}

  reserve(estimate: Usage, providerId: string): void {
    for (const k of Object.keys(KEYS) as (keyof Usage)[]) {
      if (this.used[k] + (estimate[k] ?? 0) > this.limits[KEYS[k]]) throw new AiError('BUDGET_EXCEEDED', providerId);
    }
  }

  commit(usage: Usage): void {
    for (const k of Object.keys(KEYS) as (keyof Usage)[]) this.used[k] += usage[k] ?? 0;
  }

  snapshot(): Required<Usage> {
    return { ...this.used };
  }
}
