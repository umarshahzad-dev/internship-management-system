import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AppService } from '../../app.service';
import { NestApplicationLogger, sanitizeLogMetadata } from '../../infrastructure/services/nest-application-logger.service';
import { CorrelationIdMiddleware, CorrelatedRequest } from '../middleware/correlation-id.middleware';
import { getCorrelationId, resolveCorrelationId } from './request-context';

describe('F-10 Observability: correlation IDs, structured redaction, and liveness/readiness', () => {
  it('accepts valid correlation IDs and replaces invalid or injected headers with a fresh UUID', () => {
    expect(resolveCorrelationId('req-abc_123.45')).toBe('req-abc_123.45');
    expect(resolveCorrelationId('bad header\r\nSet-Cookie: evil=1')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(resolveCorrelationId('')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(resolveCorrelationId('x'.repeat(200))).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('propagates correlationId through Express response headers and AsyncLocalStorage', () => {
    const middleware = new CorrelationIdMiddleware();
    const setHeader = vi.fn();
    const req = {
      headers: { 'x-correlation-id': 'trace-f10-001' },
    } as unknown as CorrelatedRequest;
    const res = { setHeader } as never;

    let observedCorrelationId: string | undefined;
    middleware.use(req, res, () => {
      observedCorrelationId = getCorrelationId();
    });

    expect(req.id).toBe('trace-f10-001');
    expect(observedCorrelationId).toBe('trace-f10-001');
    expect(setHeader).toHaveBeenCalledWith('X-Correlation-Id', 'trace-f10-001');
    expect(setHeader).toHaveBeenCalledWith('X-Request-Id', 'trace-f10-001');
  });

  it('redacts credentials, tokens, and PII fields in structured log metadata', () => {
    const sanitized = sanitizeLogMetadata({
      internshipId: 'int-1',
      password: 'PlainPassword123!',
      refreshToken: 'secret-token',
      tcKimlik: '12345678901',
      iban: 'TR000000000000000000000000',
      phone: '05551112233',
      recipientEmail: 'student@example.edu',
      nested: { authorization: 'Bearer secret', status: 'PENDING_COMMISSION' },
    });

    expect(sanitized).toEqual({
      internshipId: 'int-1',
      password: '[REDACTED]',
      refreshToken: '[REDACTED]',
      tcKimlik: '[REDACTED]',
      iban: '[REDACTED]',
      phone: '[REDACTED]',
      recipientEmail: '[REDACTED]',
      nested: { authorization: '[REDACTED]', status: 'PENDING_COMMISSION' },
    });

    const logger = new NestApplicationLogger();
    expect(() => logger.log('TestContext', 'Safe operational event', { internshipId: 'int-1' })).not.toThrow();
  });

  it('distinguishes liveness (/health) from readiness (/ready) and sanitizes 503 failure details', async () => {
    const failingDb = {
      query: vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED 10.0.1.25:5432')),
    };
    const healthyStorage = {
      checkHealth: vi.fn().mockResolvedValue(undefined),
    };
    const silentLogger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };

    const serviceWithDownDb = new AppService(
      failingDb as never,
      healthyStorage as never,
      silentLogger,
    );

    // Liveness stays fast and ok even when external DB is down
    expect(serviceWithDownDb.getHealth()).toMatchObject({ status: 'ok' });

    // Readiness fails with 503 and does NOT leak internal IP/host/credentials
    await expect(serviceWithDownDb.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    try {
      await serviceWithDownDb.getReadiness();
    } catch (err) {
      const response = (err as ServiceUnavailableException).getResponse() as Record<string, unknown>;
      expect(response).toMatchObject({
        status: 'error',
        checks: {
          database: 'unavailable',
          storage: 'ok',
        },
      });
      expect(JSON.stringify(response)).not.toContain('10.0.1.25');
    }

    const healthyDb = { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const failingStorage = {
      checkHealth: vi.fn().mockRejectedValue(new Error('MinIO bucket secret-bucket unreachable')),
    };
    const serviceWithDownStorage = new AppService(
      healthyDb as never,
      failingStorage as never,
      silentLogger,
    );
    try {
      await serviceWithDownStorage.getReadiness();
    } catch (err) {
      const response = (err as ServiceUnavailableException).getResponse() as Record<string, unknown>;
      expect(response).toMatchObject({
        status: 'error',
        checks: {
          database: 'ok',
          storage: 'unavailable',
        },
      });
      expect(JSON.stringify(response)).not.toContain('secret-bucket');
    }

    const fullyReadyService = new AppService(
      healthyDb as never,
      healthyStorage as never,
      silentLogger,
    );
    await expect(fullyReadyService.getReadiness()).resolves.toMatchObject({
      status: 'ok',
      checks: {
        database: 'ok',
        storage: 'ok',
      },
    });
  });
});
