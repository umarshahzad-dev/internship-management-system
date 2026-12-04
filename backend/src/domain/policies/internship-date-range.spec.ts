import { describe, expect, it } from 'vitest';
import {
  formatInstitutionalDateOnly,
  hasDateArrived,
  INSTITUTIONAL_TIMEZONE,
  isFutureDate,
  toInstitutionalDateOnly,
  toUtcDateOnly,
} from './internship-date-range';

describe('internship-date-range helpers', () => {
  it('uses Europe/Istanbul institutional calendar boundaries without hardcoded offsets', () => {
    expect(INSTITUTIONAL_TIMEZONE).toBe('Europe/Istanbul');
    const startDate = new Date('2026-06-01T00:00:00.000Z');
    const justBeforeIstanbulMidnight = new Date('2026-05-31T20:59:59.999Z');
    const atIstanbulMidnight = new Date('2026-05-31T21:00:00.000Z');

    expect(formatInstitutionalDateOnly(justBeforeIstanbulMidnight)).toBe('2026-05-31');
    expect(formatInstitutionalDateOnly(atIstanbulMidnight)).toBe('2026-06-01');
    expect(toInstitutionalDateOnly(atIstanbulMidnight).toISOString()).toBe('2026-06-01T00:00:00.000Z');
    expect(toUtcDateOnly(startDate).toISOString()).toBe('2026-06-01T00:00:00.000Z');
    expect(hasDateArrived(startDate, justBeforeIstanbulMidnight)).toBe(false);
    expect(hasDateArrived(startDate, atIstanbulMidnight)).toBe(true);
  });

  it('detects future dates strictly after today in Europe/Istanbul', () => {
    const nowBeforeMidnight = new Date('2026-06-10T20:59:59.000Z');
    const nowAfterIstanbulMidnight = new Date('2026-06-10T21:00:00.000Z');

    expect(isFutureDate(new Date('2026-06-11T00:00:00.000Z'), nowBeforeMidnight)).toBe(true);
    expect(isFutureDate(new Date('2026-06-11T00:00:00.000Z'), nowAfterIstanbulMidnight)).toBe(false);
    expect(isFutureDate(new Date('2026-06-10T12:00:00.000Z'), nowBeforeMidnight)).toBe(false);
    expect(formatInstitutionalDateOnly('2026-06-11')).toBe('2026-06-11');
    expect(hasDateArrived('2026-06-01', new Date('2026-05-31T21:00:00.000Z'))).toBe(true);
  });
});
