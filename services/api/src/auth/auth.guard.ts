import {
  createParamDecorator,
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { VERIFIER } from '../tokens';
import type { AuthPrincipal, TokenVerifier } from './verifier';

type AuthedRequest = Request & { principal?: AuthPrincipal };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(VERIFIER) private readonly verifier: TokenVerifier) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const h = req.headers.authorization;
    if (!h?.startsWith('Bearer ')) throw new UnauthorizedException('missing_token');
    try {
      req.principal = await this.verifier.verify(h.slice(7));
      return true;
    } catch {
      throw new UnauthorizedException('invalid_token');
    }
  }
}

export const Principal = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthPrincipal => {
  const p = ctx.switchToHttp().getRequest<AuthedRequest>().principal;
  if (!p) throw new UnauthorizedException();
  return p;
});
