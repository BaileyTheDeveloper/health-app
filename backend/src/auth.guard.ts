import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export type AuthenticatedRequest = { authSubject: string } & Record<string, unknown>;

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly jwks;

  constructor(config: ConfigService) {
    const supabaseUrl = config.getOrThrow<string>('SUPABASE_URL').replace(/\/$/, '');
    this.jwks = createRemoteJWKSet(new URL(`${supabaseUrl}/auth/v1/.well-known/jwks.json`));
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest & { headers: Record<string, string | undefined> }>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer access token required');
    }

    try {
      const token = authorization.slice('Bearer '.length);
      const { payload } = await jwtVerify(token, this.jwks, {
        algorithms: ['ES256', 'RS256'],
      });
      if (typeof payload.sub !== 'string') {
        throw new UnauthorizedException('Invalid access token subject');
      }
      request.authSubject = payload.sub;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
