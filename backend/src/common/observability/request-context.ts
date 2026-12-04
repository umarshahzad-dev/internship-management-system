import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

export interface RequestContextStore {
  correlationId: string;
}

const requestContextStorage = new AsyncLocalStorage<RequestContextStore>();

export const CORRELATION_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export function isValidCorrelationId(value: unknown): value is string {
  return typeof value === 'string' && CORRELATION_ID_PATTERN.test(value.trim());
}

export function resolveCorrelationId(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    const raw = Array.isArray(candidate) ? candidate[0] : candidate;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (CORRELATION_ID_PATTERN.test(trimmed)) {
        return trimmed;
      }
    }
  }
  return randomUUID();
}

export function runWithRequestContext<T>(
  store: RequestContextStore,
  callback: () => T,
): T {
  return requestContextStorage.run(store, callback);
}

export function getCorrelationId(): string | undefined {
  return requestContextStorage.getStore()?.correlationId;
}
