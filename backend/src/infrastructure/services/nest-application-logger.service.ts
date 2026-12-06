import { Injectable, Logger } from '@nestjs/common';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { getCorrelationId } from '../../common/observability/request-context';

const SENSITIVE_KEY_FRAGMENTS = [
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'csrf',
  'tckimlik',
  'tc_kimlik',
  'iban',
  'phone',
  'contactphone',
  'address',
  'scannedpdfbase64',
  'signature',
  'email',
];

export function sanitizeLogMetadata(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 4) return '[TRUNCATED]';
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeLogMetadata(item, depth + 1));
  }

  const record = value as Record<string, unknown>;
  const sanitized: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEY_FRAGMENTS.some((fragment) => lowerKey.includes(fragment))) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = sanitizeLogMetadata(entry, depth + 1);
    }
  }
  return sanitized;
}

@Injectable()
export class NestApplicationLogger extends IApplicationLogger {
  private formatStructuredMessage(
    level: 'INFO' | 'WARN' | 'ERROR',
    context: string,
    message: string,
    meta?: Record<string, unknown>,
  ): string {
    const correlationId = getCorrelationId();
    const sanitizedMeta = meta
      ? (sanitizeLogMetadata(meta) as Record<string, unknown>)
      : undefined;

    if (!correlationId && !sanitizedMeta) {
      return message;
    }

    return JSON.stringify({
      level,
      context,
      message,
      ...(correlationId ? { correlationId } : {}),
      ...(sanitizedMeta ? { meta: sanitizedMeta } : {}),
    });
  }

  log(context: string, message: string, meta?: Record<string, unknown>): void {
    new Logger(context).log(this.formatStructuredMessage('INFO', context, message, meta));
  }

  warn(context: string, message: string, meta?: Record<string, unknown>): void {
    new Logger(context).warn(this.formatStructuredMessage('WARN', context, message, meta));
  }

  error(
    context: string,
    message: string,
    trace?: unknown,
    meta?: Record<string, unknown>,
  ): void {
    const formattedTrace =
      trace instanceof Error
        ? trace.stack || trace.message
        : typeof trace === 'string'
          ? trace
          : undefined;
    new Logger(context).error(
      this.formatStructuredMessage('ERROR', context, message, meta),
      formattedTrace,
    );
  }
}
