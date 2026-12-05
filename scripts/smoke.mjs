// Smoke test ponta a ponta contra a stack local (API + worker + Postgres + Redis + S3).
// Uso: set -a; . ./.env; set +a; node scripts/smoke.mjs   (requer AUTH_DEV_HS256_SECRET; apenas dev)
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { SignJWT } from 'jose';

const API = process.env.SMOKE_API_URL ?? `http://localhost:${process.env.API_PORT ?? 3000}`;
const secret = process.env.AUTH_DEV_HS256_SECRET;
if (!secret) throw new Error('AUTH_DEV_HS256_SECRET ausente');
const tok = (sub) =>
  new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(sub)
    .setIssuer(process.env.AUTH_ISSUER_URL).setAudience(process.env.AUTH_AUDIENCE)
    .setIssuedAt().setExpirationTime('5m').sign(new TextEncoder().encode(secret));
const call = async (method, path, sub, body) => {
  const r = await fetch(API + path, {
    method,
    headers: { authorization: `Bearer ${await tok(sub)}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
};

const user = `smoke-${Date.now()}`;
assert((await fetch(`${API}/v1/health`).then((r) => r.json())).status === 'ok', 'health ok');
const cap = await call('POST', '/v1/captures', user, { source: 'audio_session', consentAcknowledged: true, consentPolicyVersion: '2026-10' });
assert(cap.status === 201, 'captura criada');
// STT mock: o "áudio" é texto UTF-8 (sem conteúdo na fila; o worker lê do S3 e verifica SHA-256).
const audio = Buffer.from('O Pedro indicou o livro Torto Arado. Preciso pagar a conta de luz sexta.');
const sha = createHash('sha256').update(audio).digest('hex');
const up = await call('POST', `/v1/captures/${cap.body.id}/upload-url`, user, { mime: 'audio/m4a', sizeBytes: audio.length, checksumSha256: sha });
assert(up.status === 201, 'upload-url assinado emitido');
const put = await fetch(up.body.uploadUrl, {
  method: 'PUT', body: audio,
  headers: { 'content-type': 'audio/m4a' },
});
assert(put.ok, `upload direto ao S3 via URL assinada (HTTP ${put.status})`);
const done = await call('POST', `/v1/captures/${cap.body.id}/complete`, user, {});
assert(done.status === 202, 'captura enfileirada no BullMQ');
let status = '';
for (let i = 0; i < 30 && status !== 'ready'; i++) {
  await new Promise((r) => setTimeout(r, 300));
  status = (await call('GET', `/v1/captures/${cap.body.id}`, user)).body.status;
}
assert(status === 'ready', 'worker processou (transcrição MOCK) -> ready');
const ans = await call('POST', '/v1/assistant/messages', user, { question: 'Qual livro o Pedro indicou?' });
assert(ans.body.citations.length > 0 && ans.body.answer.includes('Torto Arado'), 'consulta responde com citação');
const other = await call('POST', '/v1/assistant/messages', `${user}-other`, { question: 'Qual livro o Pedro indicou?' });
assert(other.body.insufficientEvidence === true, 'outro usuário não vê a memória');
assert((await call('DELETE', `/v1/captures/${cap.body.id}`, user)).status === 204, 'exclusão');
assert((await call('GET', '/v1/memories', user)).body.length === 0, 'memórias derivadas removidas');
assert((await fetch(up.body.uploadUrl.split('?')[0])).status !== 200, 'objeto não acessível/removido do S3');
console.log('SMOKE PASSED');
