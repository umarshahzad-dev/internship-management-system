import { BadRequestException, CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuditInterceptor } from './audit.interceptor';

function createHttpContext(overrides: {
  method?: string;
  url?: string;
  ip?: string;
  remoteAddress?: string;
  forwardedFor?: string;
  body?: unknown;
  query?: Record<string, unknown>;
  statusCode?: number;
}) {
  const req = {
    method: overrides.method ?? 'POST',
    url: overrides.url ?? '/api/v1/users',
    ip: overrides.ip,
    socket: { remoteAddress: overrides.remoteAddress ?? '127.0.0.1' },
    headers: {
      'x-forwarded-for': overrides.forwardedFor,
      'content-type': 'application/json',
      'user-agent': 'vitest',
    },
    body: overrides.body,
    query: overrides.query ?? {},
    user: { id: 'actor-1', role: 'ADMIN' },
  };
  const res = { statusCode: overrides.statusCode ?? 201 };
  const context = {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
    }),
  } as unknown as ExecutionContext;
  return context;
}

describe('AuditInterceptor', () => {
  it('redacts KVKK PII and secret fields recursively while keeping non-PII attributes intact', async () => {
    const createLog = vi.fn().mockResolvedValue(undefined);
    const interceptor = new AuditInterceptor({ createLog } as never);
    const body = {
      firstName: 'Ada',
      isRemote: true,
      status: 'APPLIED',
      tcKimlik: '10000000146',
      tc_kimlik: '10000000146',
      phone: '+905551112233',
      address: 'Konya, TR',
      iban: 'TR330006100511123456789001',
      scannedPdfBase64: 'JVBERi0xLjQK...',
      signature: 'signed-blob',
      password: 'SecretPassword123!',
      company: {
        contactPhone: '+903320001122',
        name: 'Example Co',
      },
      items: [{ token: 'secret-tok', iban: 'TR00', title: 'Document A' }],
    };

    const handler: CallHandler = { handle: () => of({ ok: true }) };
    await lastValueFrom(
      interceptor.intercept(
        createHttpContext({
          url: '/api/v1/users?token=raw-url-token&page=1',
          ip: '10.0.0.5',
          forwardedFor: '203.0.113.99, 10.0.0.1',
          body,
          query: { token: 'query-token', role: 'STUDENT' },
        }),
        handler,
      ),
    );

    expect(createLog).toHaveBeenCalledOnce();
    const saved = createLog.mock.calls[0][0];
    expect(saved.ipAddress).toBe('10.0.0.5');
    expect(saved.path).toBe('/api/v1/users?token=%5BREDACTED%5D&page=1');
    expect(saved.payload).toMatchObject({
      firstName: 'Ada',
      isRemote: true,
      status: 'APPLIED',
      tcKimlik: '[REDACTED]',
      tc_kimlik: '[REDACTED]',
      phone: '[REDACTED]',
      address: '[REDACTED]',
      iban: '[REDACTED]',
      scannedPdfBase64: '[REDACTED]',
      signature: '[REDACTED]',
      password: '[REDACTED]',
      company: {
        contactPhone: '[REDACTED]',
        name: 'Example Co',
      },
      items: [{ token: '[REDACTED]', iban: '[REDACTED]', title: 'Document A' }],
      query: { token: '[REDACTED]', role: 'STUDENT' },
    });
  });

  it('ignores spoofed x-forwarded-for when falling back to socket remoteAddress', async () => {
    const createLog = vi.fn().mockResolvedValue(undefined);
    const interceptor = new AuditInterceptor({ createLog } as never);
    const handler: CallHandler = {
      handle: () => throwError(() => new BadRequestException('invalid input')),
    };

    await expect(
      lastValueFrom(
        interceptor.intercept(
          createHttpContext({
            method: 'PATCH',
            remoteAddress: '198.51.100.2',
            forwardedFor: '1.2.3.4',
            body: { tcKimlik: '10000000146' },
          }),
          handler,
        ),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        ipAddress: '198.51.100.2',
        statusCode: 400,
      }),
    );
  });

  it('skips audit persistence for GET requests', async () => {
    const createLog = vi.fn();
    const interceptor = new AuditInterceptor({ createLog } as never);
    const handler: CallHandler = { handle: () => of({ data: [] }) };

    await lastValueFrom(
      interceptor.intercept(createHttpContext({ method: 'GET' }), handler),
    );

    expect(createLog).not.toHaveBeenCalled();
  });

  it('does not mutate nested request.query objects and preserves query/headers when body is an array', async () => {
    const createLog = vi.fn().mockResolvedValue(undefined);
    const interceptor = new AuditInterceptor({ createLog } as never);
    const liveQuery = { filter: { token: 'live-secret', status: 'OPEN' } };
    const arrayBody = [{ tcKimlik: '10000000146', name: 'Ada' }];
    const handler: CallHandler = { handle: () => of({ ok: true }) };

    await lastValueFrom(
      interceptor.intercept(
        createHttpContext({
          body: arrayBody,
          query: liveQuery,
        }),
        handler,
      ),
    );

    expect(liveQuery.filter.token).toBe('live-secret');
    expect(arrayBody[0].tcKimlik).toBe('10000000146');
    const saved = createLog.mock.calls[0][0];
    expect(saved.payload).toMatchObject({
      body: [{ tcKimlik: '[REDACTED]', name: 'Ada' }],
      query: { filter: { token: '[REDACTED]', status: 'OPEN' } },
      headers: { 'content-type': 'application/json', 'user-agent': 'vitest' },
    });
  });
});
