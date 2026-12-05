import { describe, expect, it } from 'vitest';
import { elapsedMs, formatDuration, initialSession, sessionReducer, shouldWarnLimit, type SessionEvent, type SessionState } from './session';

const run = (events: SessionEvent[], s: SessionState = initialSession) => events.reduce(sessionReducer, s);

describe('sessionReducer', () => {
  it('nao grava sem consentimento', () => {
    const s = run([{ type: 'REQUEST_START' }, { type: 'PAUSE', now: 1 }, { type: 'TICK', now: 2 }]);
    expect(s.phase).toBe('awaiting_consent');
    expect(s.consentAcknowledged).toBe(false);
  });
  it('cancelar consentimento volta a idle', () => {
    expect(run([{ type: 'REQUEST_START' }, { type: 'CONSENT_CANCELLED' }]).phase).toBe('idle');
  });
  it('pausa nao conta tempo e retomada continua', () => {
    const s = run([
      { type: 'REQUEST_START' },
      { type: 'CONSENT_CONFIRMED', now: 0 },
      { type: 'PAUSE', now: 10_000 },
      { type: 'RESUME', now: 50_000 },
    ]);
    expect(elapsedMs(s, 55_000)).toBe(15_000);
  });
  it('continua sem limite fixo de sessao', () => {
    const s = run([{ type: 'REQUEST_START' }, { type: 'CONSENT_CONFIRMED', now: 0 }, { type: 'TICK', now: 8 * 60 * 60_000 }]);
    expect(s.phase).toBe('recording');
    expect(elapsedMs(s, 8 * 60 * 60_000)).toBe(8 * 60 * 60_000);
  });
  it('nao mostra aviso de limite fixo', () => {
    const s = run([{ type: 'REQUEST_START' }, { type: 'CONSENT_CONFIRMED', now: 0 }]);
    expect(shouldWarnLimit(s, 54 * 60_000)).toBe(false);
    expect(shouldWarnLimit(s, 56 * 60_000)).toBe(false);
  });
  it('nova sessao exige novo consentimento', () => {
    const s = run([{ type: 'REQUEST_START' }, { type: 'CONSENT_CONFIRMED', now: 0 }, { type: 'STOP', now: 1000, reason: 'user' }, { type: 'REQUEST_START' }]);
    expect(s.phase).toBe('awaiting_consent');
    expect(s.consentAcknowledged).toBe(false);
    expect(s.accumulatedMs).toBe(0);
  });
  it('retoma sem limite fixo', () => {
    const s = run([{ type: 'REQUEST_START' }, { type: 'CONSENT_CONFIRMED', now: 0 }, { type: 'PAUSE', now: 60 * 60_000 }]);
    expect(sessionReducer(s, { type: 'RESUME', now: 2 * 60 * 60_000 }).phase).toBe('recording');
  });
});

describe('formatDuration', () => {
  it('formata', () => {
    expect(formatDuration(65_000)).toBe('01:05');
    expect(formatDuration(3_600_000)).toBe('1:00:00');
  });
});
