import { describe, expect, it } from 'vitest';
import { loadEnv } from './index';

const base = { AUTH_ISSUER_URL: 'https://issuer.test', AUTH_AUDIENCE: 'memora-api', NODE_ENV: 'test' };
describe('loadEnv', () => {
  it('pins Firebase issuer, audience and keys to the configured project', () => {
    const env = loadEnv({ AUTH_PROVIDER: 'firebase', FIREBASE_PROJECT_ID: 'memora-test', AUTH_JWKS_URL: 'https://evil.test', AUTH_AUDIENCE: 'other' });
    expect(env.AUTH_ISSUER_URL).toBe('https://securetoken.google.com/memora-test');
    expect(env.AUTH_AUDIENCE).toBe('memora-test');
    expect(env.AUTH_JWKS_URL).toContain('www.googleapis.com/');
  });
  it('rejects Firebase without a project and mixed dev credentials', () => {
    expect(() => loadEnv({ AUTH_PROVIDER: 'firebase' })).toThrow();
    expect(() => loadEnv({ NODE_ENV: 'development', AUTH_PROVIDER: 'firebase', FIREBASE_PROJECT_ID: 'memora-test', AUTH_DEV_HS256_SECRET: 'x'.repeat(32) })).toThrow();
  });
  it('exige um mecanismo de auth', () => {
    expect(() => loadEnv(base)).toThrow(/AUTH_JWKS_URL/);
  });
  it('proíbe segredo dev em produção', () => {
    expect(() =>
      loadEnv({ ...base, NODE_ENV: 'production', AUTH_DEV_HS256_SECRET: 'x'.repeat(32) }),
    ).toThrow(/proibido/);
  });
  it('sem NODE_ENV explícito assume produção e rejeita HS256', () => {
    const { NODE_ENV: _n, ...noEnv } = base;
    expect(() => loadEnv({ ...noEnv, AUTH_DEV_HS256_SECRET: 'x'.repeat(32) })).toThrow(/proibido/);
    expect(loadEnv({ ...noEnv, AUTH_JWKS_URL: 'https://issuer.test/jwks' }).NODE_ENV).toBe('production');
  });
  it('não vaza valores no erro', () => {
    try {
      loadEnv({ ...base, AUTH_DEV_HS256_SECRET: 'short-secret-value' });
    } catch (e) {
      expect(String(e)).not.toContain('short-secret-value');
    }
  });
  it('aceita config válida', () => {
    expect(loadEnv({ ...base, AUTH_DEV_HS256_SECRET: 'x'.repeat(32) }).STT_PROVIDER).toBe('mock');
  });
});
