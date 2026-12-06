import { HttpStatus } from '@nestjs/common';
import { DomainException } from '../exceptions/domain.exception';

const DOMAIN_CODE_TO_HTTP_STATUS: Readonly<Record<string, number>> = {
  VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
  INVALID_CURRENT_PASSWORD: HttpStatus.BAD_REQUEST,
  INVALID_OR_EXPIRED_TOKEN: HttpStatus.BAD_REQUEST,
  INVALID_PASSWORD: HttpStatus.BAD_REQUEST,
  INVALID_FILE_CONTENT: HttpStatus.BAD_REQUEST,

  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  TOKEN_REUSE_DETECTED: HttpStatus.UNAUTHORIZED,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
  UNAUTHORIZED: HttpStatus.UNAUTHORIZED,

  FORBIDDEN: HttpStatus.FORBIDDEN,

  NOT_FOUND: HttpStatus.NOT_FOUND,
  USER_NOT_FOUND: HttpStatus.NOT_FOUND,
  EVALUATION_MISSING: HttpStatus.NOT_FOUND,
  TOKEN_EXPIRED: HttpStatus.NOT_FOUND,
  TOKEN_USED: HttpStatus.NOT_FOUND,

  CONFLICT: HttpStatus.CONFLICT,
  DUPLICATE_APPLICATION: HttpStatus.CONFLICT,
  EMPLOYER_EVALUATION_MISSING: HttpStatus.CONFLICT,
  INVALID_STATE: HttpStatus.CONFLICT,
  INVALID_STATE_TRANSITION: HttpStatus.CONFLICT,
  REQUIRED_DOCUMENTS_MISSING: HttpStatus.CONFLICT,
  SGK_NOT_ACTIVE: HttpStatus.CONFLICT,

  FILE_TYPE_NOT_ALLOWED: HttpStatus.UNSUPPORTED_MEDIA_TYPE,

  ACCOUNT_LOCKED: 423,
  TOO_MANY_REQUESTS: HttpStatus.TOO_MANY_REQUESTS,

  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
  COMPILATION_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
  LOGBOOK_SUBMITTED_PDF_GENERATION_FAILED: HttpStatus.BAD_GATEWAY,
  COMPILATION_TIMEOUT: HttpStatus.GATEWAY_TIMEOUT,
};

export function mapDomainExceptionToHttpStatus(exception: DomainException): number {
  if (
    exception.code === 'FILE_TYPE_NOT_ALLOWED' &&
    (exception.message === 'Unsupported file type' ||
      exception.message === 'File content does not match declared file type')
  ) {
    return HttpStatus.BAD_REQUEST;
  }

  return DOMAIN_CODE_TO_HTTP_STATUS[exception.code] ?? HttpStatus.BAD_REQUEST;
}
