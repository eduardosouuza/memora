import { describe, expect, it } from 'vitest';
import { AssistantAnswer, CreateCaptureRequest, UploadUrlRequest } from './index';

describe('contracts', () => {
  it('exige consentimento explícito', () => {
    expect(CreateCaptureRequest.safeParse({ source: 'audio_session' }).success).toBe(false);
    expect(
      CreateCaptureRequest.safeParse({ source: 'audio_session', consentAcknowledged: false }).success,
    ).toBe(false);
    const ok = CreateCaptureRequest.parse({ source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: '2026-10' });
    expect(ok.locale).toBe('pt-BR');
  });
  it('não aceita user_id do cliente (strip)', () => {
    const r = CreateCaptureRequest.parse({
      source: 'text_note',
      consentAcknowledged: true,
      consentPolicyVersion: '2026-10',
      userId: 'attacker',
    });
    expect('userId' in r).toBe(false);
  });
  it('valida upload', () => {
    expect(
      UploadUrlRequest.safeParse({ mime: 'application/x-sh', sizeBytes: 10, checksumSha256: 'a'.repeat(64) })
        .success,
    ).toBe(false);
    expect(
      UploadUrlRequest.safeParse({ mime: 'audio/m4a', sizeBytes: 10, checksumSha256: 'a'.repeat(64) })
        .success,
    ).toBe(true);
  });
  it('resposta do assistente tem citações', () => {
    expect(
      AssistantAnswer.safeParse({ answer: 'x', citations: [], confidence: 0, insufficientEvidence: true })
        .success,
    ).toBe(true);
  });
});

import { ProcessCaptureJob } from './index';
describe('ProcessCaptureJob', () => {
  it('rejeita conteúdo no payload da fila', () => {
    const id = '00000000-0000-4000-8000-000000000000';
    expect(ProcessCaptureJob.safeParse({ captureId: id, userId: 'u' }).success).toBe(true);
    expect(ProcessCaptureJob.safeParse({ captureId: id, userId: 'u', transcript: 'x' }).success).toBe(false);
  });
});
