/** Backoff exponencial com jitter "full" e teto. `rand` injetável para testes. */
export function backoffMs(attempt: number, opts: { baseMs?: number; maxMs?: number; rand?: () => number } = {}): number {
  const base = opts.baseMs ?? 2_000;
  const max = opts.maxMs ?? 10 * 60_000;
  const rand = opts.rand ?? Math.random;
  const cap = Math.min(max, base * 2 ** Math.max(0, attempt));
  return Math.round(cap / 2 + rand() * (cap / 2));
}
