import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Optional,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { getCorrelationId } from '../observability/request-context';
import { mapDomainExceptionToHttpStatus } from './domain-exception-http-status';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(@Optional() private readonly logger?: IApplicationLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { id?: string }>();
    const correlationId = request?.id || getCorrelationId() || undefined;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Internal server error';

    if (exception instanceof DomainException) {
      status = mapDomainExceptionToHttpStatus(exception);
      code = exception.code;
      message = exception.message;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
        code = this.mapHttpStatusToCode(status);
      } else if (typeof res === 'object' && res !== null) {
        const errorObj = res as Record<string, unknown>;
        if (status === HttpStatus.SERVICE_UNAVAILABLE && errorObj.checks) {
          response.status(status).json({
            ...errorObj,
            correlationId,
          });
          return;
        }
        const rawMessage = errorObj.message;
        message = Array.isArray(rawMessage)
          ? rawMessage.join('; ')
          : (rawMessage as string) || message;
        code = (errorObj.error as string) || this.mapHttpStatusToCode(status);
      }
    } else if (exception instanceof Error) {
      this.logger?.error(
        GlobalExceptionFilter.name,
        'Unhandled exception',
        exception.stack,
        {
          method: request?.method,
          path: request?.url ? request.url.split('?')[0] : undefined,
        },
      );
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      code = 'INTERNAL_ERROR';
      message = 'Internal server error';
    } else {
      this.logger?.error(GlobalExceptionFilter.name, 'Unhandled non-Error throwable');
    }

    response.status(status).json({
      error: {
        code,
        message,
        correlationId,
      },
    });
  }

  private mapHttpStatusToCode(status: number): string {
    switch (status) {
      case 400:
        return 'VALIDATION_ERROR';
      case 401:
        return 'UNAUTHENTICATED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      case 429:
        return 'RATE_LIMITED';
      default:
        return 'HTTP_ERROR';
    }
  }
}
