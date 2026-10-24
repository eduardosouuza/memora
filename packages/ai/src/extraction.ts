import { ExtractionResult, type ExtractionItem } from '@memora/contracts';
import { AiError, isAiError } from './errors';
import {
  EXTRACTION_PROMPT_ID,
  EXTRACTION_PROMPT_VERSION,
  buildExtractionMessagesV1,
  type PromptSegment,
} from './prompts/extraction-v1';
import type { CallCtx, LlmProvider, Usage } from './providers';

const norm = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Validação pós-LLM ("grounding"), independente do modelo:
 * - descarta itens cujos segmentIds não pertencem à captura ou cujo quote não é literal;
 * - zera pessoas não presentes no trecho citado;
 * - zera datas absolutas (ainda não há resolvedor determinístico de `dueText`).
 */
export function groundExtraction(
  items: ExtractionItem[],
  captureId: string,
  segments: PromptSegment[],
): { items: ExtractionItem[]; dropped: number } {
  const byId = new Map(segments.map((s) => [s.id, s.text]));
  const out: ExtractionItem[] = [];
  for (const it of items) {
    const { source } = it;
    if (source.captureId !== captureId || !source.segmentIds.every((id) => byId.has(id))) continue;
    const cited = norm(source.segmentIds.map((id) => byId.get(id)).join(' '));
    if (!cited.includes(norm(source.quote))) continue;
    const said = (name: string | null) => (name !== null && cited.includes(norm(name)) ? name : null);
    if (it.kind === 'task') {
      const dueText = it.dueText !== null && cited.includes(norm(it.dueText)) ? it.dueText : null;
      out.push({ ...it, assignee: said(it.assignee), dueText, dueAt: null });
    } else if (it.kind === 'decision') {
      const by = (it.decidedBy ?? []).filter((n) => said(n) !== null);
      out.push({ ...it, decidedBy: by.length ? by : null, decidedAt: null });
    } else {
      out.push({ ...it, subject: said(it.subject) });
    }
  }
  return { items: out, dropped: items.length - out.length };
}

export interface ExtractionRun {
  items: ExtractionItem[];
  dropped: number;
  usage: Usage;
  providerId: string;
  promptId: string;
  promptVersion: string;
}

/** Extração estruturada: prompt versionado + transcrição delimitada + Zod + grounding. */
export async function extractStructured(
  llm: LlmProvider,
  input: { captureId: string; segments: PromptSegment[] },
  ctx: CallCtx,
  opts: { maxOutputTokens?: number } = {},
): Promise<ExtractionRun> {
  if (input.segments.length === 0) {
    return { items: [], dropped: 0, usage: {}, providerId: llm.id, promptId: EXTRACTION_PROMPT_ID, promptVersion: EXTRACTION_PROMPT_VERSION };
  }
  let res;
  try {
    res = await llm.generateStructured(
      {
        promptId: EXTRACTION_PROMPT_ID,
        promptVersion: EXTRACTION_PROMPT_VERSION,
        messages: buildExtractionMessagesV1(input),
        schema: ExtractionResult,
        maxOutputTokens: opts.maxOutputTokens ?? 4_000,
        temperature: 0,
      },
      ctx,
    );
  } catch (e) {
    // Erros desconhecidos de provider são normalizados: corpo bruto (pode conter conteúdo) é descartado.
    throw isAiError(e) ? e : new AiError('TRANSIENT', llm.id);
  }
  const grounded = groundExtraction(res.data.items, input.captureId, input.segments);
  return {
    ...grounded,
    usage: res.usage,
    providerId: llm.id,
    promptId: EXTRACTION_PROMPT_ID,
    promptVersion: EXTRACTION_PROMPT_VERSION,
  };
}
