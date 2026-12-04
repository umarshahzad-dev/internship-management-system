import { ArgumentsHost, HttpException, HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../exceptions/domain.exception';
import { runWithRequestContext } from '../observability/request-context';
import { mapDomainExceptionToHttpStatus } from './domain-exception-http-status';
import { GlobalExceptionFilter } from './global-exception.filter';

function createHost(correlationId?: string) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ id: correlationId, method: 'POST', url: '/api/v1/test?token=secret' }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('GlobalExceptionFilter & mapDomainExceptionToHttpStatus', () => {
  it('returns 500 INTERNAL_ERROR without leaking unexpected Error messages or stacks', () => {
    const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const filter = new GlobalExceptionFilter(logger);
    const { host, status, json } = createHost('req-123');
    const sensitiveError = new Error('SELECT * FROM users failed: postgres://user:secret@db:5432');

    filter.catch(sensitiveError, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        correlationId: 'req-123',
      },
    });
    expect(logger.error).toHaveBeenCalledWith(
      'GlobalExceptionFilter',
      'Unhandled exception',
      expect.any(String),
      { method: 'POST', path: '/api/v1/test' },
    );
  });

  it('handles non-Error thrown values with 500 INTERNAL_ERROR', () => {
    const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const filter = new GlobalExceptionFilter(logger);
    const { host, status, json } = createHost();

    filter.catch('unexpected string failure', host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        correlationId: undefined,
      },
    });
  });

  it('maps DomainException codes to HTTP statuses at the presentation boundary and propagates AsyncLocalStorage correlationId', () => {
    const filter = new GlobalExceptionFilter({ log: vi.fn(), warn: vi.fn(), error: vi.fn() });
    const { host, status, json } = createHost();

    runWithRequestContext({ correlationId: 'ctx-corr-789' }, () => {
      filter.catch(new DomainException('FORBIDDEN', 'Access denied'), host);
    });

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'FORBIDDEN',
        message: 'Access denied',
        correlationId: 'ctx-corr-789',
      },
    });
  });

  it.each([
    [new DomainException('VALIDATION_ERROR', 'Bad input'), 400],
    [new DomainException('INVALID_CREDENTIALS', 'Wrong password'), 401],
    [new DomainException('FORBIDDEN', 'Denied'), 403],
    [new DomainException('NOT_FOUND', 'Missing'), 404],
    [new DomainException('INVALID_STATE_TRANSITION', 'Invalid transition'), 409],
    [new DomainException('REQUIRED_DOCUMENTS_MISSING', 'Missing doc'), 409],
    [new DomainException('FILE_TYPE_NOT_ALLOWED', 'Unsupported file type'), 400],
    [new DomainException('FILE_TYPE_NOT_ALLOWED', 'File extension .exe does not match'), 415],
    [new DomainException('ACCOUNT_LOCKED', 'Locked'), 423],
    [new DomainException('TOO_MANY_REQUESTS', 'Rate limit'), 429],
    [new DomainException('COMPILATION_ERROR', 'Typst failed'), 500],
    [new DomainException('LOGBOOK_SUBMITTED_PDF_GENERATION_FAILED', 'PDF failed after commit'), 502],
    [new DomainException('COMPILATION_TIMEOUT', 'Typst timed out'), 504],
  ])('maps %o to HTTP %i', (exception, expectedStatus) => {
    expect(mapDomainExceptionToHttpStatus(exception)).toBe(expectedStatus);
  });

  it('preserves HttpException and structured 503 readiness payloads', () => {
    const filter = new GlobalExceptionFilter({ log: vi.fn(), warn: vi.fn(), error: vi.fn() });
    const { host, status, json } = createHost('ready-corr-1');

    filter.catch(
      new ServiceUnavailableException({
        status: 'error',
        checks: { database: 'ok', storage: 'unavailable' },
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith({
      status: 'error',
      checks: { database: 'ok', storage: 'unavailable' },
      correlationId: 'ready-corr-1',
    });

    const host2 = createHost();
    filter.catch(new HttpException('Not found', HttpStatus.NOT_FOUND), host2.host);
    expect(host2.status).toHaveBeenCalledWith(404);
    expect(host2.json).toHaveBeenCalledWith({
      error: {
        code: 'NOT_FOUND',
        message: 'Not found',
        correlationId: undefined,
      },
    });
  });
});
