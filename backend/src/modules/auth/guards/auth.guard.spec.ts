import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthGuard } from './auth.guard';
import { CsrfGuard } from './csrf.guard';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';
import { AppController } from '../../../app.controller';
import { AuthController } from '../auth.controller';
import { SystemConfigController } from '../../system-config/system-config.controller';
import { PublicInternshipController } from '../../internship/public-internship.controller';
import { PublicEmployerEvaluationController } from '../../employer-evaluation/public-employer-evaluation.controller';

describe('AuthGuard', () => {
  let authGuard: AuthGuard;
  let sessionRepository: {
    findById: ReturnType<typeof vi.fn>;
    touch: ReturnType<typeof vi.fn>;
  };
  let userRepository: { findById: ReturnType<typeof vi.fn> };
  let jwtService: { verifyAccessToken: ReturnType<typeof vi.fn> };
  let dateProvider: { now: ReturnType<typeof vi.fn> };
  let config: { get: ReturnType<typeof vi.fn> };
  let mockContext: {
    switchToHttp: () => { getRequest: () => Record<string, unknown> };
  };

  beforeEach(() => {
    sessionRepository = {
      findById: vi.fn(),
      touch: vi.fn(),
    };
    userRepository = { findById: vi.fn() };
    jwtService = { verifyAccessToken: vi.fn() };
    dateProvider = {
      now: vi.fn().mockReturnValue(new Date('2026-08-30T12:00:00Z')),
    };
    config = {
      get: vi.fn((_key: string, defaultValue: unknown) =>
        Promise.resolve(defaultValue),
      ),
    };

    authGuard = new AuthGuard(
      sessionRepository as never,
      userRepository as never,
      jwtService as never,
      dateProvider as never,
      config as never,
    );

    mockContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          cookies: {},
          headers: {},
        }),
      }),
    };
  });

  it('queries sessionRepository.findById once for a valid session cookie', async () => {
    const session = {
      id: 'session1',
      userId: 'user1',
      csrfToken: 'csrf',
      isRevoked: () => false,
      isExpired: () => false,
      lastActivityAt: new Date('2026-08-30T11:59:30Z'),
    };
    sessionRepository.findById.mockResolvedValue(session);
    userRepository.findById.mockResolvedValue({
      id: 'user1',
      isActive: true,
      email: { toValue: () => 'student@example.com' },
      firstName: 'Student',
      lastName: 'User',
      role: { getValue: () => 'STUDENT' },
      departmentId: 'dept1',
    });
    const request = { cookies: { imas_session: 'session1' }, headers: {} };
    mockContext.switchToHttp = () => ({ getRequest: () => request });

    const result = await authGuard.canActivate(mockContext as never);
    expect(result).toBe(true);
    expect(sessionRepository.findById).toHaveBeenCalledTimes(1);
    expect(userRepository.findById).toHaveBeenCalledTimes(1);
    expect(request).toHaveProperty('user');
    expect(request).toHaveProperty('session');
  });

  it('queries sessionRepository.findById once for a valid Bearer token and rejects mismatched session user', async () => {
    const session = {
      id: 'session-bearer',
      userId: 'user1',
      csrfToken: 'csrf-bearer',
      isRevoked: () => false,
      isExpired: () => false,
      lastActivityAt: new Date('2026-08-30T11:55:00Z'),
    };
    jwtService.verifyAccessToken.mockResolvedValue({
      sub: 'user1',
      sessionId: 'session-bearer',
    });
    sessionRepository.findById.mockResolvedValue(session);
    userRepository.findById.mockResolvedValue({
      id: 'user1',
      isActive: true,
      email: { toValue: () => 'student@example.com' },
      firstName: 'Student',
      lastName: 'User',
      role: { getValue: () => 'STUDENT' },
      departmentId: 'dept1',
    });
    const request = {
      cookies: {},
      headers: { authorization: 'Bearer valid.jwt.token' },
    };
    mockContext.switchToHttp = () => ({ getRequest: () => request });

    const result = await authGuard.canActivate(mockContext as never);
    expect(result).toBe(true);
    expect(sessionRepository.findById).toHaveBeenCalledTimes(1);
    expect(sessionRepository.touch).toHaveBeenCalledTimes(1);

    jwtService.verifyAccessToken.mockResolvedValueOnce({
      sub: 'other-user',
      sessionId: 'session-bearer',
    });
    await expect(authGuard.canActivate(mockContext as never)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException when no credentials', async () => {
    const request = { cookies: {}, headers: {} };
    mockContext.switchToHttp = () => ({ getRequest: () => request });

    await expect(authGuard.canActivate(mockContext as never)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should return true and bypass authentication when route is marked with @Public()', async () => {
    const mockReflector = {
      getAllAndOverride: vi.fn().mockReturnValue(true),
    };
    const guardWithReflector = new AuthGuard(
      sessionRepository as never,
      userRepository as never,
      jwtService as never,
      dateProvider as never,
      config as never,
      mockReflector as never,
    );

    const publicContext = {
      getHandler: () => 'someHandler',
      getClass: () => 'someClass',
      switchToHttp: () => ({
        getRequest: () => ({ cookies: {}, headers: {} }),
      }),
    };

    const result = await guardWithReflector.canActivate(publicContext as never);
    expect(result).toBe(true);
    expect(mockReflector.getAllAndOverride).toHaveBeenCalledWith('isPublic', [
      'someHandler',
      'someClass',
    ]);
    expect(sessionRepository.findById).not.toHaveBeenCalled();
  });

  it('prevents CSRF bypass when a cookie-authenticated request also sends a dummy Bearer header (F13-001)', async () => {
    const session = {
      id: 'session1',
      userId: 'user1',
      csrfToken: 'valid-csrf',
      isRevoked: () => false,
      isExpired: () => false,
      lastActivityAt: new Date('2026-08-30T11:59:30Z'),
    };
    sessionRepository.findById.mockResolvedValue(session);
    userRepository.findById.mockResolvedValue({
      id: 'user1',
      isActive: true,
      email: { toValue: () => 'student@example.com' },
      firstName: 'Student',
      lastName: 'User',
      role: { getValue: () => 'STUDENT' },
      departmentId: 'dept1',
    });

    const request: Record<string, unknown> = {
      cookies: { imas_session: 'session1' },
      headers: { authorization: 'Bearer dummy-bypass-attempt' },
    };
    mockContext.switchToHttp = () => ({ getRequest: () => request });

    await expect(authGuard.canActivate(mockContext as never)).resolves.toBe(true);
    expect(request.authMethod).toBe('cookie');

    const csrfGuard = new CsrfGuard();
    expect(() => csrfGuard.canActivate(mockContext as never)).toThrow(
      ForbiddenException,
    );

    // Providing the matching CSRF token succeeds for cookie auth
    (request.headers as Record<string, string>)['x-csrf-token'] = 'valid-csrf';
    expect(csrfGuard.canActivate(mockContext as never)).toBe(true);
  });

  it('skips CSRF only when AuthGuard authenticated via Bearer token (F13-001)', async () => {
    const session = {
      id: 'session-bearer',
      userId: 'user1',
      csrfToken: 'csrf-bearer',
      isRevoked: () => false,
      isExpired: () => false,
      lastActivityAt: new Date('2026-08-30T11:59:30Z'),
    };
    jwtService.verifyAccessToken.mockResolvedValue({
      sub: 'user1',
      sessionId: 'session-bearer',
    });
    sessionRepository.findById.mockResolvedValue(session);
    userRepository.findById.mockResolvedValue({
      id: 'user1',
      isActive: true,
      email: { toValue: () => 'student@example.com' },
      firstName: 'Student',
      lastName: 'User',
      role: { getValue: () => 'STUDENT' },
      departmentId: 'dept1',
    });

    const request: Record<string, unknown> = {
      cookies: {},
      headers: { authorization: 'Bearer valid.jwt.token' },
    };
    mockContext.switchToHttp = () => ({ getRequest: () => request });

    await expect(authGuard.canActivate(mockContext as never)).resolves.toBe(true);
    expect(request.authMethod).toBe('bearer');

    const csrfGuard = new CsrfGuard();
    expect(csrfGuard.canActivate(mockContext as never)).toBe(true);
  });

  it('marks all intentionally public endpoints with @Public() for global AuthGuard (F13-007)', () => {
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, AppController)).toBe(true);
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, PublicInternshipController)).toBe(true);
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, PublicEmployerEvaluationController)).toBe(true);
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, AuthController.prototype.login),
    ).toBe(true);
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, AuthController.prototype.refresh),
    ).toBe(true);
    expect(
      Reflect.getMetadata(
        IS_PUBLIC_KEY,
        AuthController.prototype.passwordResetRequest,
      ),
    ).toBe(true);
    expect(
      Reflect.getMetadata(
        IS_PUBLIC_KEY,
        AuthController.prototype.passwordResetConfirm,
      ),
    ).toBe(true);
    expect(
      Reflect.getMetadata(
        IS_PUBLIC_KEY,
        SystemConfigController.prototype.getPublicConfigs,
      ),
    ).toBe(true);
    // Protected AuthController routes remain non-public
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, AuthController.prototype.me),
    ).toBeUndefined();
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, AuthController.prototype.logout),
    ).toBeUndefined();
  });
});
