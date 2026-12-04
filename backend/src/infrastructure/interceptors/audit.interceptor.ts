import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Optional,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IAuditLogRepository } from '../../application/ports/audit-log.repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { mapDomainExceptionToHttpStatus } from '../../common/filters/domain-exception-http-status';
import { getCorrelationId } from '../../common/observability/request-context';
import { NestApplicationLogger } from '../services/nest-application-logger.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger: IApplicationLogger;

  constructor(
    private readonly auditLogRepository: IAuditLogRepository,
    @Optional() logger?: IApplicationLogger,
  ) {
    this.logger = logger ?? new NestApplicationLogger();
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<
      Request & { id?: string; user?: { id?: string; role?: string } }
    >();
    const response = httpContext.getResponse<Response>();

    const isMutation = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(
      request.method,
    );
    if (!isMutation) return next.handle();

    const ipAddress = request.ip || request.socket?.remoteAddress || 'UNKNOWN';
    const userId = request.user?.id || null;
    const userRole = request.user?.role || null;
    const correlationId = request.id || getCorrelationId();

    const redactedBody = request.body
      ? this.redactSensitiveData(request.body)
      : undefined;
    const payload: Record<string, unknown> =
      redactedBody && typeof redactedBody === 'object' && !Array.isArray(redactedBody)
        ? { ...(redactedBody as Record<string, unknown>) }
        : redactedBody !== undefined
          ? { body: redactedBody }
          : {};
    payload.query = this.redactSensitiveData(request.query ?? {});
    payload.headers = this.redactSensitiveData({
      'content-type': request.headers['content-type'],
      'user-agent': request.headers['user-agent'],
    });
    if (correlationId) {
      payload.correlationId = correlationId;
    }

    return next.handle().pipe(
      tap({
        next: () =>
          this.logAction(
            request,
            response.statusCode,
            userId,
            userRole,
            ipAddress,
            payload,
          ),
        error: (error: unknown) => {
          const statusCode = this.resolveErrorStatus(error);
          this.logAction(
            request,
            statusCode,
            userId,
            userRole,
            ipAddress,
            payload,
          );
        },
      }),
    );
  }

  private resolveErrorStatus(error: unknown): number {
    if (error instanceof DomainException) {
      return mapDomainExceptionToHttpStatus(error);
    }
    const errObj = error as {
      status?: number;
      getStatus?: () => number;
    } | null;
    if (errObj && typeof errObj.getStatus === 'function') {
      return errObj.getStatus();
    }
    if (errObj && typeof errObj.status === 'number') {
      return errObj.status;
    }
    return 500;
  }

  private logAction(
    req: Request,
    statusCode: number,
    userId: string | null,
    userRole: string | null,
    ipAddress: string,
    payload: Record<string, unknown> | null,
  ) {
    this.auditLogRepository
      .createLog({
        userId,
        userRole,
        method: req.method,
        path: this.sanitizeUrl(req.url),
        payload,
        ipAddress,
        statusCode,
      })
      .catch((err: Error) =>
        this.logger.error(AuditInterceptor.name, 'Failed to write audit log', err.stack),
      );
  }

  private redactSensitiveData(data: unknown): unknown {
    if (!data || typeof data !== 'object') return data;
    if (Array.isArray(data)) {
      return data.map((item) => this.redactSensitiveData(item));
    }

    const sensitiveKeys = [
      'password',
      'token',
      'secret',
      'authorization',
      'csrf',
      'cookie',
      'x-csrf-token',
      'tckimlik',
      'tc_kimlik',
      'iban',
      'phone',
      'contactphone',
      'address',
      'scannedpdfbase64',
      'signature',
    ];

    const record = data as Record<string, unknown>;
    const sanitized: Record<string, unknown> = {};
    for (const key of Object.keys(record)) {
      if (sensitiveKeys.some((sk) => key.toLowerCase().includes(sk))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof record[key] === 'object' && record[key] !== null) {
        sanitized[key] = this.redactSensitiveData(record[key]);
      } else {
        sanitized[key] = record[key];
      }
    }
    return sanitized;
  }

  private sanitizeUrl(value: string): string {
    try {
      const parsed = new URL(value, 'http://audit.local');
      for (const key of ['token', 'authorization', 'cookie', 'x-csrf-token']) {
        if (parsed.searchParams.has(key)) parsed.searchParams.set(key, '[REDACTED]');
      }
      return `${parsed.pathname}${parsed.search}`;
    } catch {
      return value;
    }
  }
}
