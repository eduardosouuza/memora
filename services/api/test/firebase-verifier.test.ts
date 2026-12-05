import { beforeAll, describe, expect, it } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';
import { FirebaseTokenVerifier } from '../src/auth/firebase-verifier';

describe('Firebase ID tokens (real RSA signature, local test keys)', () => {
  let keys: Awaited<ReturnType<typeof generateKeyPair>>;
  let verifier: FirebaseTokenVerifier;
  beforeAll(async () => {
    keys = await generateKeyPair('RS256');
    verifier = new FirebaseTokenVerifier('memora-test', createLocalJWKSet({ keys: [{ ...await exportJWK(keys.publicKey), kid: 'test-key', alg: 'RS256' }] }));
  });
  async function token(overrides: JWTPayload = {}) {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({ iss: 'https://securetoken.google.com/memora-test', aud: 'memora-test', sub: 'alice', iat: now, exp: now + 3600, auth_time: now - 10, ...overrides })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).sign(keys.privateKey);
  }
  it('derives a namespaced tenant from the verified subject', async () => {
    expect(await verifier.verify(await token({ userId: 'bob' }))).toEqual({ userId: 'firebase:memora-test:alice' });
  });
  it.each([
    { aud: 'other-project' }, { iss: 'https://issuer.test' }, { exp: 1 }, { sub: '' }, { sub: 'a'.repeat(129) },
    { auth_time: 9999999999 }, { auth_time: '123' }, { auth_time: undefined }, { iat: 9999999999 }, { exp: undefined },
  ])('rejects invalid claims %#', async (claims) => {
    await expect(verifier.verify(await token(claims))).rejects.toThrow();
  });
  it('rejects a different signing key', async () => {
    const wrong = await generateKeyPair('RS256');
    const forged = await new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).sign(wrong.privateKey);
    await expect(verifier.verify(forged)).rejects.toThrow();
  });
  it('rejects unsigned emulator tokens', async () => {
    const unsigned = `${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: 'alice' })).toString('base64url')}.`;
    await expect(verifier.verify(unsigned)).rejects.toThrow();
  });
});
