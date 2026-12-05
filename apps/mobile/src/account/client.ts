import { z } from 'zod';
import { AssistantAnswer, Capture, Memory, Task, NoteInput, MemoryUpdate, UpdateTask } from '@memora/contracts';
import { getSessionUser } from '../auth/session';
import { ApiCallError } from '../upload/capturesApi';

export function accountClient(baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000', http: typeof fetch = fetch) {
  const session = getSessionUser();
  async function call<T>(path: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, method = 'GET', body?: unknown): Promise<T> {
    if (!session || getSessionUser() !== session) throw new ApiCallError(401, 'session_changed');
    const token = await session.getIdToken();
    if (getSessionUser() !== session) throw new ApiCallError(401, 'session_changed');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const response = await http(`${baseUrl.replace(/\/$/, '')}/v1/${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: ctrl.signal });
      const json: unknown = response.status === 204 ? undefined : await response.json();
      if (getSessionUser() !== session) throw new ApiCallError(401, 'session_changed');
      if (!response.ok) throw new ApiCallError(response.status, response.status === 409 ? 'version_conflict' : 'request_failed');
      const result = schema.safeParse(json);
      if (!result.success) throw new ApiCallError(502, 'invalid_response');
      return result.data;
    } catch (e) { if (e instanceof ApiCallError) throw e; throw new ApiCallError(0, 'network'); }
    finally { clearTimeout(timer); }
  }
  return {
    memories: () => call('memories', z.array(Memory)),
    memory: (id: string) => call(`memories/${encodeURIComponent(id)}`, Memory),
    note: (content: string) => call('notes', Memory, 'POST', NoteInput.parse({ content })),
    update: (id: string, content: string, version: number) => call(`memories/${encodeURIComponent(id)}`, Memory, 'PATCH', MemoryUpdate.parse({ content, version })),
    remove: (id: string) => call(`memories/${encodeURIComponent(id)}`, z.undefined(), 'DELETE'),
    captures: () => call('captures', z.array(Capture)),
    capture: (id: string) => call(`captures/${encodeURIComponent(id)}`, Capture),
    retryCapture: (id: string) => call(`captures/${encodeURIComponent(id)}/retry`, z.object({ status: z.string() }), 'POST', {}),
    removeCapture: (id: string) => call(`captures/${encodeURIComponent(id)}`, z.undefined(), 'DELETE'),
    ask: (question: string) => call('assistant/messages', AssistantAnswer, 'POST', { question }),
    tasks: () => call('tasks', z.array(Task)),
    confirm: (memoryId: string) => call('tasks', Task, 'POST', { memoryId, confirmed: true }),
    updateTask: (id: string, patch: z.infer<typeof UpdateTask>) => call(`tasks/${encodeURIComponent(id)}`, Task, 'PATCH', UpdateTask.parse(patch)),
  };
}
export function accountError(e: unknown): string {
  if (e instanceof ApiCallError) {
    if (e.status === 401) return 'Sua sessão mudou ou expirou. Entre novamente.';
    if (e.status === 404) return 'Este registro foi removido ou não está disponível para sua conta.';
    if (e.status === 409) return 'A memória mudou. Atualize a página antes de salvar novamente.';
    if (e.status === 400) return 'Confira os dados e use uma data futura para o lembrete.';
  }
  return 'Não foi possível conectar. Confira a internet e tente novamente. Seu texto não foi apagado.';
}
