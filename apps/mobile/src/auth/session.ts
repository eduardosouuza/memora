/**
 * Provedor de token da sessão do usuário. O app ainda não tem login (pendente: provedor OIDC).
 * Até lá, o token fica nulo e a fila de upload permanece em "aguardando login" — o áudio fica salvo
 * localmente e nunca é descartado. Nenhum token é embutido no app.
 */
let current: string | null = null;
const listeners = new Set<() => void>();

export function setSessionToken(token: string | null): void {
  current = token;
  for (const l of listeners) l();
}
export async function getSessionToken(): Promise<string | null> {
  return current;
}
export function onSessionTokenChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
