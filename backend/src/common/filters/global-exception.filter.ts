import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { DomainException } from '../exceptions/domain.exception';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Internal server error';

    if (exception instanceof DomainException) {
      status = exception.statusCode;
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
        message = (errorObj.message as string) || message;
        code = (errorObj.error as string) || code;
      }
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
      if (
        exception.name === 'QueryFailedError' ||
        exception.name === 'TypeORMError' ||
        'driverError' in (exception as unknown as Record<string, unknown>)
      ) {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        code = 'INTERNAL_ERROR';
        message = 'Internal server error';
      } else {
        status = HttpStatus.BAD_REQUEST;
        code = 'VALIDATION_ERROR';
        message = exception.message;
      }
    }

    const reqWithId = request as unknown as { id?: string };
    response.status(status).json({
      error: {
        code,
        message,
        correlationId: reqWithId?.id || undefined,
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
