import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role, UserRole } from '../../domain/value-objects/role.vo';
import { MaintenanceModeMiddleware } from './maintenance-mode.middleware';

describe('MaintenanceModeMiddleware', () => {
  let sessions: { findById: ReturnType<typeof vi.fn> };
  let users: { findById: ReturnType<typeof vi.fn> };
  let configs: { findByKey: ReturnType<typeof vi.fn> };
  let jwtService: { verifyAccessToken: ReturnType<typeof vi.fn> };
  let middleware: MaintenanceModeMiddleware;

  beforeEach(() => {
    sessions = { findById: vi.fn() };
    users = { findById: vi.fn() };
    configs = { findByKey: vi.fn().mockResolvedValue('true') };
    jwtService = { verifyAccessToken: vi.fn() };
    middleware = new MaintenanceModeMiddleware(
      sessions as never,
      users as never,
      configs as never,
      jwtService as never,
    );
  });

  it('allows admin sessions, blocks students, and keeps health/login available', async () => {
    const next = vi.fn();
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    sessions.findById.mockResolvedValue({
      userId: 'admin-id',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    users.findById.mockResolvedValue({ role: new Role(UserRole.ADMIN), isActive: true });

    await middleware.use(
      {
        originalUrl: '/api/v1/admin/internships',
        headers: { cookie: 'imas_session=session-id' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );
    expect(next).toHaveBeenCalledOnce();

    next.mockClear();
    users.findById.mockResolvedValue({ role: new Role(UserRole.STUDENT), isActive: true });
    await middleware.use(
      {
        originalUrl: '/api/v1/internships',
        headers: { cookie: 'imas_session=session-id' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );
    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'MAINTENANCE_MODE',
        message: 'Sistem bakım nedeniyle geçici olarak kapalıdır.',
      },
    });

    next.mockClear();
    await middleware.use(
      { originalUrl: '/api/v1/health', headers: {}, cookies: {} } as never,
      { status } as never,
      next,
    );
    await middleware.use(
      { originalUrl: '/api/v1/auth/login', headers: {}, cookies: {} } as never,
      { status } as never,
      next,
    );
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('rejects forged, non-admin, or revoked Bearer tokens during maintenance mode', async () => {
    const next = vi.fn();
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });

    // Forged / unverifiable token
    jwtService.verifyAccessToken.mockResolvedValue(null);
    await middleware.use(
      {
        originalUrl: '/api/v1/internships',
        headers: { authorization: 'Bearer forged-token' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );
    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenLastCalledWith(503);

    // Valid Bearer token belonging to a STUDENT
    jwtService.verifyAccessToken.mockResolvedValue({
      sub: 'student-1',
      sessionId: 'sess-student',
      role: 'STUDENT',
      departmentId: 'dept-1',
    });
    sessions.findById.mockResolvedValue({
      id: 'sess-student',
      userId: 'student-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    users.findById.mockResolvedValue({ id: 'student-1', role: new Role(UserRole.STUDENT), isActive: true });
    await middleware.use(
      {
        originalUrl: '/api/v1/internships',
        headers: { authorization: 'Bearer student-jwt' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );
    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenLastCalledWith(503);

    // Valid ADMIN JWT but revoked session
    jwtService.verifyAccessToken.mockResolvedValue({
      sub: 'admin-1',
      sessionId: 'sess-revoked',
      role: 'ADMIN',
      departmentId: null,
    });
    sessions.findById.mockResolvedValue({
      id: 'sess-revoked',
      userId: 'admin-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });
    users.findById.mockResolvedValue({ id: 'admin-1', role: new Role(UserRole.ADMIN), isActive: true });
    await middleware.use(
      {
        originalUrl: '/api/v1/internships',
        headers: { authorization: 'Bearer revoked-admin-jwt' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );
    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenLastCalledWith(503);
  });

  it('allows an active ADMIN with a verified Bearer token and active session during maintenance mode', async () => {
    const next = vi.fn();
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });

    jwtService.verifyAccessToken.mockResolvedValue({
      sub: 'admin-1',
      sessionId: 'sess-admin',
      role: 'ADMIN',
      departmentId: null,
    });
    sessions.findById.mockResolvedValue({
      id: 'sess-admin',
      userId: 'admin-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    users.findById.mockResolvedValue({ id: 'admin-1', role: new Role(UserRole.ADMIN), isActive: true });

    await middleware.use(
      {
        originalUrl: '/api/v1/internships',
        headers: { authorization: 'Bearer valid-admin-jwt' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );
    expect(next).toHaveBeenCalledOnce();
    expect(status).not.toHaveBeenCalled();
  });

  it('treats malformed non-UUID session IDs as invalid and returns 503 instead of throwing 500', async () => {
    const next = vi.fn();
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    sessions.findById.mockRejectedValue(
      Object.assign(new Error('invalid input syntax for type uuid: "not-a-uuid"'), { code: '22P02' }),
    );

    await middleware.use(
      {
        originalUrl: '/api/v1/internships',
        headers: { cookie: 'imas_session=not-a-uuid' },
        cookies: {},
      } as never,
      { status } as never,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(503);
  });
});
