import { EXTRACTION_SCHEMA_VERSION, type ExtractionItem } from '@memora/contracts';
import { AiError } from './errors';
import { EXTRACTION_PROMPT_ID, parseTranscriptBlock } from './prompts/extraction-v1';
import { estimateTokens, type CallCtx, type LlmProvider, type LlmStructuredRequest, type Usage } from './providers';

const TASK_HINT = /\b(preciso|vou|lembrar de|comprar|ligar|pagar|marcar|enviar)\b/i;
const SUGGEST_HINT = /\b(seria bom|talvez|poderia|deveria)\b/i;
const DECISION_HINT = /\b(decidimos|decidi|ficou decidido|vamos adiar|combinamos)\b/i;
const HEARSAY_HINT = /\b(ouvi dizer|parece que|dizem que|acho que)\b/i;

/**
 * LLM MOCK determinístico. NÃO usa modelo algum: aplica regras fixas por segmento.
 * Nunca preenche datas, pessoas ou responsáveis (sempre null) — o mock não "entende" o texto.
 * Falhas injetáveis (`failWith`) servem para testar retries/classificação.
 */
export class MockLlmProvider implements LlmProvider {
  readonly id = 'mock';
  readonly version = '1';
  constructor(private readonly opts: { failWith?: AiError['code'] } = {}) {}

  async generateStructured<T>(req: LlmStructuredRequest<T>, ctx: CallCtx): Promise<{ data: T; usage: Usage }> {
    if (this.opts.failWith) throw new AiError(this.opts.failWith, this.id);
    const input = req.messages.map((m) => m.content).join('\n');
    const usage: Usage = { inputTokens: estimateTokens(input), outputTokens: 0 };
    ctx.budget?.reserve({ inputTokens: usage.inputTokens, outputTokens: req.maxOutputTokens }, this.id);
    if (req.promptId !== EXTRACTION_PROMPT_ID) throw new AiError('INPUT_REJECTED', this.id);
    const user = req.messages.find((m) => m.role === 'user');
    const block = user ? parseTranscriptBlock(user.content) : null;
    if (!block) throw new AiError('INPUT_REJECTED', this.id);

    const items: ExtractionItem[] = [];
    for (const s of block.segments) {
      const source = { captureId: block.captureId, segmentIds: [s.id], quote: s.text.slice(0, 500) };
      if (DECISION_HINT.test(s.text)) {
        items.push({ kind: 'decision', decision: s.text.slice(0, 500), decidedBy: null, decidedAt: null, confidence: 0.5, source });
      } else if (TASK_HINT.test(s.text) || SUGGEST_HINT.test(s.text)) {
        items.push({
          kind: 'task', title: s.text.slice(0, 200), dueAt: null, dueText: null, assignee: null,
          commitment: SUGGEST_HINT.test(s.text) ? 'suggested' : 'explicit', confidence: 0.5, source,
        });
      } else {
        items.push({
          kind: 'fact', statement: s.text.slice(0, 500), subject: null,
          certainty: HEARSAY_HINT.test(s.text) ? 'hearsay' : 'stated', confidence: 0.4, source,
        });
      }
    }
    const raw = { schemaVersion: EXTRACTION_SCHEMA_VERSION, items };
    usage.outputTokens = estimateTokens(JSON.stringify(raw));
    const parsed = req.schema.safeParse(raw);
    if (!parsed.success) throw new AiError('INVALID_OUTPUT', this.id);
    ctx.budget?.commit(usage);
    return { data: parsed.data, usage };
  }
}
