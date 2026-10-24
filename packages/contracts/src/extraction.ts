import { z } from 'zod';

/**
 * Contratos de extração estruturada (MEM-003, `extraction.v1`).
 * Regra: nunca inventar datas, pessoas ou compromissos — campos ausentes ficam `null`.
 * Todo item exige fonte (segmentos da transcrição) e confiança.
 */
export const EXTRACTION_SCHEMA_VERSION = 'extraction.v1' as const;

export const SourceRef = z
  .object({
    captureId: z.string().uuid(),
    segmentIds: z.array(z.string().min(1)).min(1),
    /** Trecho literal dos segmentos citados (validado no servidor). */
    quote: z.string().min(1).max(500),
  })
  .strict();
export type SourceRef = z.infer<typeof SourceRef>;

const Base = z.object({
  confidence: z.number().min(0).max(1),
  source: SourceRef,
});

const IsoDateTime = z.string().datetime({ offset: true });

export const ExtractedTask = Base.extend({
  kind: z.literal('task'),
  title: z.string().min(1).max(200),
  /** Só preenchido quando resolvido de forma determinística a partir de `dueText`. */
  dueAt: IsoDateTime.nullable(),
  /** Expressão original ("sexta"), sem resolver. */
  dueText: z.string().min(1).max(100).nullable(),
  /** Nome como dito na fonte; null se não dito. */
  assignee: z.string().min(1).max(120).nullable(),
  commitment: z.enum(['explicit', 'suggested']),
})
  .strict()
  .refine((t) => t.dueAt === null || t.dueText !== null, {
    message: 'dueAt exige dueText explícito na fonte',
    path: ['dueAt'],
  });
export type ExtractedTask = z.infer<typeof ExtractedTask>;

export const ExtractedFact = Base.extend({
  kind: z.literal('fact'),
  statement: z.string().min(1).max(500),
  subject: z.string().min(1).max(120).nullable(),
  certainty: z.enum(['stated', 'hearsay', 'uncertain']),
}).strict();
export type ExtractedFact = z.infer<typeof ExtractedFact>;

export const ExtractedDecision = Base.extend({
  kind: z.literal('decision'),
  decision: z.string().min(1).max(500),
  decidedBy: z.array(z.string().min(1).max(120)).min(1).nullable(),
  decidedAt: IsoDateTime.nullable(),
}).strict();
export type ExtractedDecision = z.infer<typeof ExtractedDecision>;

export const ExtractionItem = z.union([ExtractedTask, ExtractedFact, ExtractedDecision]);
export type ExtractionItem = z.infer<typeof ExtractionItem>;

export const ExtractionResult = z
  .object({
    schemaVersion: z.literal(EXTRACTION_SCHEMA_VERSION),
    items: z.array(ExtractionItem).max(100),
  })
  .strict();
export type ExtractionResult = z.infer<typeof ExtractionResult>;
