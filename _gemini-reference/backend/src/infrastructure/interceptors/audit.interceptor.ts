import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { IAuditLogRepository } from '../../application/ports/audit-log.repository.port';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly auditLogRepository: IAuditLogRepository) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request & { user?: { id?: string; role?: string } }>();
    const response = httpContext.getResponse<Response>();

    const isMutation = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(
      request.method,
    );
    if (!isMutation) return next.handle();

    const forwarded = request.headers['x-forwarded-for'];
    const ipAddress =
      typeof forwarded === 'string'
        ? forwarded.split(',')[0].trim()
        : Array.isArray(forwarded)
          ? forwarded[0].trim()
          : request.socket?.remoteAddress || 'UNKNOWN';

    const userId = request.user?.id || null;
    const userRole = request.user?.role || null;

    const payload: Record<string, unknown> = request.body
      ? (this.redactSensitiveData(JSON.parse(JSON.stringify(request.body))) as Record<string, unknown>)
      : {};
    payload.query = this.redactSensitiveData({ ...(request.query ?? {}) });
    payload.headers = this.redactSensitiveData({
      'content-type': request.headers['content-type'],
      'user-agent': request.headers['user-agent'],
    });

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
          const errObj = error as { statusCode?: number; status?: number; getStatus?: () => number };
          const statusCode =
            errObj?.statusCode ||
            errObj?.status ||
            (typeof errObj?.getStatus === 'function' ? errObj.getStatus() : 500);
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
        this.logger.error('Failed to write audit log', err.stack),
      );
  }

  private redactSensitiveData(data: unknown): unknown {
    if (!data || typeof data !== 'object') return data;

    const sensitiveKeys = [
      'password',
      'token',
      'secret',
      'authorization',
      'csrf',
      'cookie',
      'x-csrf-token',
    ];

    const record = data as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (sensitiveKeys.some((sk) => key.toLowerCase().includes(sk))) {
        record[key] = '[REDACTED]';
      } else if (typeof record[key] === 'object') {
        record[key] = this.redactSensitiveData(record[key]);
      }
    }
    return record;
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
