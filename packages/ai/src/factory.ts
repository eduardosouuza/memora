import type { Env } from '@memora/config';
import { MockEmbeddingProvider } from './mock-embedding';
import { MockLlmProvider } from './mock-llm';
import type { EmbeddingProvider, LlmProvider } from './providers';
import { MockSttProvider, type SttProvider } from './stt';

export type AiEnv = Pick<Env, 'NODE_ENV' | 'STT_PROVIDER' | 'LLM_PROVIDER' | 'EMBEDDING_PROVIDER'>;

export interface AiProviders {
  stt: SttProvider;
  llm: LlmProvider;
  embeddings: EmbeddingProvider;
}

const STT: Record<AiEnv['STT_PROVIDER'], () => SttProvider> = { mock: () => new MockSttProvider() };
const LLM: Record<AiEnv['LLM_PROVIDER'], () => LlmProvider> = { mock: () => new MockLlmProvider() };
const EMB: Record<AiEnv['EMBEDDING_PROVIDER'], () => EmbeddingProvider> = { mock: () => new MockEmbeddingProvider() };

/**
 * Seleciona providers pela config. Provider desconhecido falha (sem fallback silencioso).
 * Mocks são proibidos em produção: não há provider real implementado ainda.
 */
export function createAiProviders(env: AiEnv): AiProviders {
  const chosen = [env.STT_PROVIDER, env.LLM_PROVIDER, env.EMBEDDING_PROVIDER];
  if (env.NODE_ENV === 'production' && chosen.includes('mock')) {
    throw new Error('Configuração inválida: providers de IA mock não são permitidos em produção');
  }
  const stt = STT[env.STT_PROVIDER];
  const llm = LLM[env.LLM_PROVIDER];
  const emb = EMB[env.EMBEDDING_PROVIDER];
  if (!stt || !llm || !emb) throw new Error('Configuração inválida: provider de IA desconhecido');
  return { stt: stt(), llm: llm(), embeddings: emb() };
}
