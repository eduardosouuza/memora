import { describe, expect, it } from 'vitest';
import { ExtractionResult } from './index';

const source = { captureId: '7f1c2a3e-9b4d-4e5f-8a6b-1c2d3e4f5a6b', segmentIds: ['s1'], quote: 'pagar a conta' };
const task = {
  kind: 'task', title: 'Pagar a conta', dueAt: null, dueText: null, assignee: null,
  commitment: 'explicit', confidence: 0.6, source,
};

describe('extraction.v1', () => {
  it('aceita itens com campos ausentes como null', () => {
    const r = ExtractionResult.parse({
      schemaVersion: 'extraction.v1',
      items: [
        task,
        { kind: 'fact', statement: 'Ana mudou de time', subject: null, certainty: 'hearsay', confidence: 0.4, source },
        { kind: 'decision', decision: 'Adiar lançamento', decidedBy: null, decidedAt: null, confidence: 0.7, source },
      ],
    });
    expect(r.items).toHaveLength(3);
  });
  it('exige campos explícitos (undefined não vira null implícito)', () => {
    const { assignee: _a, ...semAssignee } = task;
    expect(ExtractionResult.safeParse({ schemaVersion: 'extraction.v1', items: [semAssignee] }).success).toBe(false);
  });
  it('exige fonte com pelo menos um segmento', () => {
    const bad = { ...task, source: { ...source, segmentIds: [] } };
    expect(ExtractionResult.safeParse({ schemaVersion: 'extraction.v1', items: [bad] }).success).toBe(false);
  });
  it('rejeita dueAt sem dueText (data inventada)', () => {
    const bad = { ...task, dueAt: '2026-10-30T12:00:00-03:00' };
    expect(ExtractionResult.safeParse({ schemaVersion: 'extraction.v1', items: [bad] }).success).toBe(false);
  });
  it('rejeita confiança fora de [0,1], campos extras e versão errada', () => {
    expect(ExtractionResult.safeParse({ schemaVersion: 'extraction.v1', items: [{ ...task, confidence: 1.2 }] }).success).toBe(false);
    expect(ExtractionResult.safeParse({ schemaVersion: 'extraction.v1', items: [{ ...task, tool: 'send_email' }] }).success).toBe(false);
    expect(ExtractionResult.safeParse({ schemaVersion: 'extraction.v2', items: [] }).success).toBe(false);
  });
});
