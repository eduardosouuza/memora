import { describe, expect, it } from 'vitest';
import { fetchHealth } from './api';

const fake = (body: unknown, ok = true) =>
  (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

describe('fetchHealth', () => {
  it('ok', async () => {
    expect((await fetchHealth('http://x/', fake({ status: 'ok', version: '0.1.0', checks: {} }))).kind).toBe('ok');
  });
  it('resposta inválida => offline', async () => {
    expect((await fetchHealth('http://x', fake({ nope: 1 }))).kind).toBe('offline');
  });
  it('erro de rede => offline', async () => {
    const f = (async () => {
      throw new Error('net');
    }) as unknown as typeof fetch;
    expect((await fetchHealth('http://x', f)).kind).toBe('offline');
  });
});
