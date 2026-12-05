import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { TokenVerifier } from './verifier';

/** Only Google's signed Firebase ID tokens. No emulator/custom tokens or client user IDs. */
export class FirebaseTokenVerifier implements TokenVerifier {
  private readonly key;
  constructor(private readonly projectId: string, key?: JWTVerifyGetKey) {
    this.key = key ?? createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
  }
  async verify(token: string) {
    const { payload } = await jwtVerify(token, this.key, {
      issuer: `https://securetoken.google.com/${this.projectId}`,
      audience: this.projectId,
      algorithms: ['RS256'],
      requiredClaims: ['sub', 'exp', 'iat', 'auth_time'],
    });
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || payload.sub.length > 128 || typeof payload.iat !== 'number' || payload.iat > now ||
      typeof payload.auth_time !== 'number' || payload.auth_time > now || payload.auth_time < 0) {
      throw new Error('invalid_firebase_claims');
    }
    // Namespace prevents a legacy dev/OIDC subject from becoming a Firebase account.
    return { userId: `firebase:${this.projectId}:${payload.sub}` };
  }
}
