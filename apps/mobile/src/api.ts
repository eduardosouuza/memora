import { HealthResponse } from '@memora/contracts';

export type HealthState =
  | { kind: 'ok' | 'degraded'; data: HealthResponse }
  | { kind: 'offline' };

/** Cliente sem segredos: apenas a URL pública da API (EXPO_PUBLIC_API_URL). */
export async function fetchHealth(baseUrl: string, f: typeof fetch = fetch): Promise<HealthState> {
  try {
    const res = await f(`${baseUrl.replace(/\/$/, '')}/v1/health`);
    if (!res.ok) return { kind: 'offline' };
    const data = HealthResponse.parse(await res.json());
    return { kind: data.status, data };
  } catch {
    return { kind: 'offline' };
  }
}
