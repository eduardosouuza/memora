import { Capture, CreateCaptureRequest, UploadUrlRequest, UploadUrlResponse } from '@memora/contracts';
import { z } from 'zod';

/** Erro de API sem conteúdo pessoal: apenas status HTTP e código. */
export class ApiCallError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`api_error:${status}:${code}`);
  }
  /** 0 = rede; 408/429/5xx = transitório. */
  get transient(): boolean {
    return this.status === 0 || this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

export interface CapturesApi {
  create(body: CreateCaptureRequest): Promise<{ id: string }>;
  uploadUrl(id: string, body: UploadUrlRequest): Promise<UploadUrlResponse>;
  complete(id: string): Promise<{ status: string }>;
  get(id: string): Promise<{ status: Capture['status'] }>;
}

const CompleteResponse = z.object({ status: z.string() });
const ErrorBody = z.object({ error: z.object({ code: z.string() }) }).or(z.object({ code: z.string() }));

/** Cliente das rotas existentes em services/api (V1Controller). Token vem do provedor (nunca embutido). */
export function createCapturesApi(baseUrl: string, getToken: () => Promise<string | null>, f: typeof fetch = fetch): CapturesApi {
  const root = baseUrl.replace(/\/$/, '');
  async function call<T>(path: string, schema: z.ZodType<T>, init: { method: string; body?: unknown }): Promise<T> {
    const token = await getToken();
    if (!token) throw new ApiCallError(401, 'no_token');
    let res: Response;
    try {
      res = await f(`${root}${path}`, {
        method: init.method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
      });
    } catch {
      throw new ApiCallError(0, 'network');
    }
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const parsed = ErrorBody.safeParse(json);
      const code = parsed.success ? ('error' in parsed.data ? parsed.data.error.code : parsed.data.code) : 'unknown';
      throw new ApiCallError(res.status, code);
    }
    const out = schema.safeParse(json);
    if (!out.success) throw new ApiCallError(502, 'invalid_response');
    return out.data;
  }
  return {
    create: (body) => call('/v1/captures', Capture.pick({ id: true }), { method: 'POST', body: CreateCaptureRequest.parse(body) }),
    uploadUrl: (id, body) => call(`/v1/captures/${id}/upload-url`, UploadUrlResponse, { method: 'POST', body: UploadUrlRequest.parse(body) }),
    complete: (id) => call(`/v1/captures/${id}/complete`, CompleteResponse, { method: 'POST', body: {} }),
    get: (id) => call(`/v1/captures/${id}`, Capture.pick({ status: true }), { method: 'GET' }),
  };
}
