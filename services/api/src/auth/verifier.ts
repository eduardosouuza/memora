import type { Env } from '@memora/config';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';

export interface AuthPrincipal {
  userId: string;
}
export interface TokenVerifier {
  verify(token: string): Promise<AuthPrincipal>;
}

/**
 * Valida JWT no servidor: assinatura (JWKS do provedor OIDC, ou HS256 só em dev/test),
 * issuer, audience e expiração. O userId é SEMPRE o claim `sub` do token.
 */
export class JoseTokenVerifier implements TokenVerifier {
  private readonly key: Parameters<typeof jwtVerify>[1];
  constructor(private readonly env: Env) {
    if (env.AUTH_JWKS_URL) this.key = createRemoteJWKSet(new URL(env.AUTH_JWKS_URL));
    else if (env.AUTH_DEV_HS256_SECRET) this.key = new TextEncoder().encode(env.AUTH_DEV_HS256_SECRET);
    else throw new Error('auth não configurada');
  }
  async verify(token: string): Promise<AuthPrincipal> {
    const { payload } = await jwtVerify(token, this.key as never, {
      issuer: this.env.AUTH_ISSUER_URL,
      audience: this.env.AUTH_AUDIENCE,
      algorithms: this.env.AUTH_JWKS_URL ? ['RS256', 'ES256'] : ['HS256'],
    });
    return { userId: requireSub(payload) };
  }
}
function requireSub(p: JWTPayload): string {
  if (typeof p.sub !== 'string' || p.sub.length === 0 || p.sub.length > 200) throw new Error('sub inválido');
  return p.sub;
}
