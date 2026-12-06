import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ISessionRepository } from '../../../application/ports/session.repository.port';
import { IUserRepository } from '../../../application/ports/user.repository.port';
import { IJwtService } from '../../../application/ports/jwt.service.port';
import { IDateProvider } from '../../../application/ports/date-provider.port';
import { IConfigProvider } from '../../../application/ports/config-provider.port';
import { Session } from '../../../domain/entities/session.entity';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    departmentId: string | null;
  };
  session?: {
    id: string;
    userId: string;
    csrfToken: string;
  };
  authMethod?: 'cookie' | 'bearer';
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: ISessionRepository,
    private readonly userRepository: IUserRepository,
    private readonly jwtService: IJwtService,
    private readonly dateProvider: IDateProvider,
    private readonly config: IConfigProvider,
    @Optional() private readonly reflector?: Reflector,
  ) {}

  private getCookieFromRequest(
    request: Request,
    name: string,
  ): string | undefined {
    if (request.cookies && request.cookies[name]) {
      return request.cookies[name] as string;
    }
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return undefined;
    const cookies = cookieHeader.split(';').reduce(
      (acc, pair) => {
        const [key, ...val] = pair.trim().split('=');
        acc[key] = val.join('=');
        return acc;
      },
      {} as Record<string, string>,
    );
    return cookies[name];
  }

  private async resolveValidSession(sessionId: string): Promise<Session | null> {
    const now = this.dateProvider.now();
    const session = await this.sessionRepository.findById(sessionId);
    if (!session || session.isRevoked() || session.isExpired(now)) {
      return null;
    }

    const idleTimeoutSeconds = await this.config.get<number>(
      'auth.session_idle_seconds',
      30 * 60,
    );
    const idleTimeoutMs = idleTimeoutSeconds * 1000;
    const lastActivity = session.lastActivityAt.getTime();
    if (now.getTime() - lastActivity > idleTimeoutMs) {
      return null;
    }

    // Throttle update: only if more than 60 seconds since last activity
    if (now.getTime() - lastActivity > 60 * 1000) {
      await this.sessionRepository.touch(session.id, now);
    }

    return session;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector) {
      const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
      if (isPublic) {
        return true;
      }
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const sessionCookie = this.getCookieFromRequest(request, 'imas_session');
    if (sessionCookie) {
      const session = await this.resolveValidSession(sessionCookie);
      if (!session) throw new UnauthorizedException('UNAUTHENTICATED');

      const user = await this.userRepository.findById(session.userId);
      if (!user || !user.isActive) {
        throw new UnauthorizedException('UNAUTHENTICATED');
      }
      request.session = {
        id: session.id,
        userId: session.userId,
        csrfToken: session.csrfToken,
      };
      request.user = {
        id: user.id,
        email: user.email.toValue(),
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.getValue(),
        departmentId: user.departmentId,
      };
      request.authMethod = 'cookie';
      return true;
    }

    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      const payload = await this.jwtService.verifyAccessToken(token);
      if (!payload || !payload.sessionId) {
        throw new UnauthorizedException('UNAUTHENTICATED');
      }
      const session = await this.resolveValidSession(payload.sessionId);
      if (!session || session.userId !== payload.sub) {
        throw new UnauthorizedException('UNAUTHENTICATED');
      }

      const user = await this.userRepository.findById(payload.sub);
      if (!user || !user.isActive) {
        throw new UnauthorizedException('UNAUTHENTICATED');
      }
      request.session = {
        id: session.id,
        userId: session.userId,
        csrfToken: session.csrfToken,
      };
      request.user = {
        id: user.id,
        email: user.email.toValue(),
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.getValue(),
        departmentId: user.departmentId,
      };
      request.authMethod = 'bearer';
      return true;
    }

    throw new UnauthorizedException('UNAUTHENTICATED');
  }
}
