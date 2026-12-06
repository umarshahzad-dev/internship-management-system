import { DomainException } from '../exceptions/domain.exception';

export const INSTITUTIONAL_TIMEZONE = 'Europe/Istanbul';

const istanbulDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: INSTITUTIONAL_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function assertEndDateAfterStartDate(start: Date, end: Date): void {
  if (start >= end) {
    throw new DomainException(
      'VALIDATION_ERROR',
      'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
    );
  }
}

export function formatInstitutionalDateOnly(date: Date | string): string {
  if (typeof date === 'string') {
    const trimmed = date.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid date value: ${date}`);
    }
    return formatInstitutionalDateOnly(parsed);
  }

  const parts = istanbulDateFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new Error('Failed to format institutional date');
  }
  return `${year}-${month}-${day}`;
}

export function toInstitutionalDateOnly(date: Date | string): Date {
  return new Date(`${formatInstitutionalDateOnly(date)}T00:00:00.000Z`);
}

export function toUtcDateOnly(date: Date): Date {
  const copy = new Date(date);
  copy.setUTCHours(0, 0, 0, 0);
  return copy;
}

export function hasDateArrived(targetDate: Date | string, now: Date | string): boolean {
  return formatInstitutionalDateOnly(now) >= formatInstitutionalDateOnly(targetDate);
}

export function isFutureDate(date: Date | string, now: Date | string): boolean {
  return formatInstitutionalDateOnly(date) > formatInstitutionalDateOnly(now);
}
