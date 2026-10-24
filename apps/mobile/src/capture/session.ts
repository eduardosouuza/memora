/**
 * Máquina de estados pura da sessão de captura (sem dependências nativas → testável).
 * Regras: gravação só após consentimento explícito por sessão; limite de 60 min (ADR 0006 #6).
 */
export const MAX_SESSION_MS = 60 * 60 * 1000;
export const WARN_BEFORE_LIMIT_MS = 5 * 60 * 1000;
/** Versão do texto de aviso a terceiros exibido ao usuário (registrada no backend em `consents`). */
export const CONSENT_POLICY_VERSION = '2026-10.f1';

export type SessionPhase = 'idle' | 'awaiting_consent' | 'recording' | 'paused' | 'stopped';
export type StopReason = 'user' | 'limit' | 'interrupted' | 'error';

export interface SessionState {
  phase: SessionPhase;
  consentAcknowledged: boolean;
  /** Tempo acumulado em trechos já encerrados (ms). */
  accumulatedMs: number;
  /** Epoch ms de quando o trecho atual começou (só em `recording`). */
  segmentStartedAt: number | null;
  stopReason: StopReason | null;
}

export type SessionEvent =
  | { type: 'REQUEST_START' }
  | { type: 'CONSENT_CONFIRMED'; now: number }
  | { type: 'CONSENT_CANCELLED' }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'STOP'; now: number; reason: StopReason }
  | { type: 'TICK'; now: number }
  | { type: 'RESET' };

export const initialSession: SessionState = {
  phase: 'idle',
  consentAcknowledged: false,
  accumulatedMs: 0,
  segmentStartedAt: null,
  stopReason: null,
};

export function elapsedMs(s: SessionState, now: number): number {
  const live = s.phase === 'recording' && s.segmentStartedAt !== null ? Math.max(0, now - s.segmentStartedAt) : 0;
  return Math.min(MAX_SESSION_MS, s.accumulatedMs + live);
}

export function remainingMs(s: SessionState, now: number): number {
  return MAX_SESSION_MS - elapsedMs(s, now);
}

export function shouldWarnLimit(s: SessionState, now: number): boolean {
  return (s.phase === 'recording' || s.phase === 'paused') && remainingMs(s, now) <= WARN_BEFORE_LIMIT_MS;
}

export function sessionReducer(s: SessionState, e: SessionEvent): SessionState {
  switch (e.type) {
    case 'REQUEST_START':
      // Cada nova sessão exige novo consentimento: nunca reaproveita o da anterior.
      return s.phase === 'idle' || s.phase === 'stopped' ? { ...initialSession, phase: 'awaiting_consent' } : s;
    case 'CONSENT_CANCELLED':
      return s.phase === 'awaiting_consent' ? initialSession : s;
    case 'CONSENT_CONFIRMED':
      if (s.phase !== 'awaiting_consent') return s;
      return { ...s, phase: 'recording', consentAcknowledged: true, segmentStartedAt: e.now };
    case 'PAUSE':
      if (s.phase !== 'recording') return s;
      return { ...s, phase: 'paused', accumulatedMs: elapsedMs(s, e.now), segmentStartedAt: null };
    case 'RESUME':
      if (s.phase !== 'paused' || remainingMs(s, e.now) <= 0) return s;
      return { ...s, phase: 'recording', segmentStartedAt: e.now };
    case 'STOP':
      if (s.phase !== 'recording' && s.phase !== 'paused') return s;
      return { ...s, phase: 'stopped', accumulatedMs: elapsedMs(s, e.now), segmentStartedAt: null, stopReason: e.reason };
    case 'TICK':
      if (s.phase === 'recording' && remainingMs(s, e.now) <= 0) {
        return sessionReducer(s, { type: 'STOP', now: e.now, reason: 'limit' });
      }
      return s;
    case 'RESET':
      return initialSession;
  }
}

/** mm:ss ou h:mm:ss para exibição e leitores de tela. */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
