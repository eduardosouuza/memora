// JavaScript · firebase-check.mjs · backend Firebase · Windows/Linux · Node >=20.19
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { loadEnv } from '../packages/config/dist/index.js';

// Read files without copying backend secrets into the mobile environment.
let failures = 0;
function report(ok, message) {
  console.log(`${ok ? 'OK' : 'PENDENTE'}: ${message}`);
  if (!ok) failures++;
}
async function readEnv(path) {
  try { return parseEnv(await readFile(new URL(path, import.meta.url), 'utf8')); }
  catch { report(false, `Arquivo ${path} ausente ou ilegível`); return {}; }
}
const backend = { ...await readEnv('../.env'), ...process.env };
const mobile = await readEnv('../apps/mobile/.env');
let configured = false;
try {
  const env = loadEnv(backend);
  configured = env.AUTH_PROVIDER === 'firebase';
  report(configured, 'Backend usa AUTH_PROVIDER=firebase');
} catch {
  report(false, 'Configuração backend inválida; confira FIREBASE_PROJECT_ID e remova AUTH_DEV_HS256_SECRET no modo Firebase');
}
const publicFields = ['API_KEY', 'PROJECT_ID', 'APP_ID', 'AUTH_DOMAIN'];
for (const field of publicFields) {
  const value = mobile[`EXPO_PUBLIC_FIREBASE_${field}`];
  report(Boolean(value && !/REPLACE_WITH|your-firebase-project/.test(value)), `Configuração pública mobile: ${field}`);
}
report(Boolean(backend.FIREBASE_PROJECT_ID && backend.FIREBASE_PROJECT_ID === mobile.EXPO_PUBLIC_FIREBASE_PROJECT_ID), 'Mesmo projeto no backend e mobile');
for (const name of ['DATABASE_URL', 'REDIS_URL', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) {
  report(Boolean(backend[name] && !/change.me/i.test(backend[name])), `${name} configurado (disponibilidade não verificada)`);
}
const origins = (backend.CORS_ORIGINS ?? '').split(',').map((v) => v.trim());
console.log(origins.includes('http://localhost:8081') ? 'OK: CORS da prévia web local' : 'INFO: Para prévia web local, inclua http://localhost:8081 em CORS_ORIGINS');

if (process.argv.includes('--online')) {
  if (configured) {
    try {
      const response = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com', { signal: AbortSignal.timeout(10000), redirect: 'error' });
      const body = await response.json();
      report(response.ok && Array.isArray(body.keys) && body.keys.length > 0, 'Chaves públicas Google acessíveis');
    } catch { report(false, 'Não foi possível consultar chaves Google'); }
  }
  try {
    const url = new URL(mobile.EXPO_PUBLIC_API_URL);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error();
    url.pathname = '/v1/health'; url.search = ''; url.hash = '';
    const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
    const body = await response.json();
    report(response.ok && body.status === 'ok', 'Healthcheck da API acessível e saudável');
  } catch { report(false, 'API indisponível ou EXPO_PUBLIC_API_URL inválida'); }
}
console.log('Login real deve ser validado em Ajustes → Entrar ou criar conta → Verificar conexão com minha conta. Este diagnóstico não autentica nem cria contas.');
process.exitCode = failures ? 1 : 0;
