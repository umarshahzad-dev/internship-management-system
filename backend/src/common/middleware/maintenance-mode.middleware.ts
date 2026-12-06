import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { IJwtService } from '../../application/ports/jwt.service.port';
import { ISessionRepository } from '../../application/ports/session.repository.port';
import { ISystemConfigRepository } from '../../application/ports/system-config.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';

const MAINTENANCE_EXEMPT_PATHS = new Set([
  '/health',
  '/ready',
  '/db-health',
  '/auth/login',
  '/auth/logout',
  '/system-configs/admin',
]);

@Injectable()
export class MaintenanceModeMiddleware implements NestMiddleware {
  private static instances = new Set<MaintenanceModeMiddleware>();
  private cached: { value: boolean; expiresAt: number } | null = null;

  constructor(
    private readonly sessions: ISessionRepository,
    private readonly users: IUserRepository,
    private readonly configs: ISystemConfigRepository,
    private readonly jwtService: IJwtService,
  ) {
    MaintenanceModeMiddleware.instances.add(this);
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const path = (req.originalUrl ?? req.path)
      .split('?')[0]
      .replace(/^\/api\/v1/, '');
    if (MAINTENANCE_EXEMPT_PATHS.has(path)) {
      return next();
    }

    const value = await this.enabled();
    if (!value) {
      return next();
    }

    const sessionId =
      req.cookies?.imas_session ??
      req.headers.cookie?.match(/(?:^|;\s*)imas_session=([^;]+)/)?.[1];
    if (sessionId && (await this.isActiveAdminSession(sessionId))) {
      return next();
    }

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token && (await this.isActiveAdminBearer(token))) {
        return next();
      }
    }

    return res.status(503).json({
      error: {
        code: 'MAINTENANCE_MODE',
        message: 'Sistem bakım nedeniyle geçici olarak kapalıdır.',
      },
    });
  }

  private async isActiveAdminBearer(token: string): Promise<boolean> {
    let payload: { sub?: string; sessionId?: string } | null = null;
    try {
      payload = await this.jwtService.verifyAccessToken(token);
    } catch {
      return false;
    }
    if (!payload?.sessionId || !payload.sub) {
      return false;
    }
    return this.isActiveAdminSession(payload.sessionId, payload.sub);
  }

  private async isActiveAdminSession(
    sessionId: string,
    expectedUserId?: string,
  ): Promise<boolean> {
    try {
      const session = await this.sessions.findById(sessionId);
      if (!session || session.revokedAt || session.expiresAt <= new Date()) {
        return false;
      }
      if (expectedUserId && session.userId !== expectedUserId) {
        return false;
      }
      const user = await this.users.findById(session.userId);
      return Boolean(user?.role.isAdmin() && user.isActive);
    } catch {
      return false;
    }
  }

  private async enabled() {
    if (this.cached && this.cached.expiresAt > Date.now()) {
      return this.cached.value;
    }
    const rawValue = await this.configs.findByKey('MAINTENANCE_MODE');
    const value = String(rawValue).toLowerCase() === 'true';
    this.cached = { value, expiresAt: Date.now() + 30_000 };
    return value;
  }

  invalidate() {
    this.cached = null;
  }

  static invalidateAll() {
    for (const instance of MaintenanceModeMiddleware.instances) {
      instance.invalidate();
    }
  }
}
