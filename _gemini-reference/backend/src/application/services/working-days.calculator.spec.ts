import { describe, it, expect } from 'vitest';
import { WorkingDaysCalculator } from './working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';

describe('WorkingDaysCalculator', () => {
  const calculator = new WorkingDaysCalculator();

  it('calculates strictly Monday-Friday working days excluding weekends', () => {
    // 2026-06-01 (Monday) to 2026-06-07 (Sunday): 5 weekdays, 2 weekend days
    const start = new Date('2026-06-01T00:00:00Z');
    const end = new Date('2026-06-07T00:00:00Z');

    const result = calculator.calculate(start, end, []);
    expect(result.workingDaysCount).toBe(5);
    expect(result.weekendDaysCount).toBe(2);
    expect(result.holidaysCount).toBe(0);
    expect(result.workingDays.length).toBe(5);
  });

  it('subtracts official holidays falling on weekdays', () => {
    // 2026-06-01 (Monday) to 2026-06-05 (Friday)
    // Holiday on Wednesday 2026-06-03
    const start = new Date('2026-06-01T00:00:00Z');
    const end = new Date('2026-06-05T00:00:00Z');
    const holiday = new Date('2026-06-03T00:00:00Z');

    const result = calculator.calculate(start, end, [holiday]);
    expect(result.workingDaysCount).toBe(4);
    expect(result.holidaysCount).toBe(1);
  });

  it('does not double count holidays that fall on weekends', () => {
    // 2026-06-01 (Monday) to 2026-06-07 (Sunday)
    // Holiday on Saturday 2026-06-06
    const start = new Date('2026-06-01T00:00:00Z');
    const end = new Date('2026-06-07T00:00:00Z');
    const holiday = new Date('2026-06-06T00:00:00Z');

    const result = calculator.calculate(start, end, [holiday]);
    expect(result.workingDaysCount).toBe(5);
    expect(result.weekendDaysCount).toBe(2);
    expect(result.holidaysCount).toBe(0);
  });

  it('correctly validates minimum 40 working days', () => {
    expect(() => calculator.validateMinimumWorkingDays(39, 40)).toThrow(DomainException);
    expect(() => calculator.validateMinimumWorkingDays(40, 40)).not.toThrow();
    expect(() => calculator.validateMinimumWorkingDays(60, 40)).not.toThrow();
  });

  it('throws validation error if startDate is after endDate', () => {
    const start = new Date('2026-07-01T00:00:00Z');
    const end = new Date('2026-06-01T00:00:00Z');
    expect(() => calculator.calculate(start, end)).toThrow(DomainException);
  });
});
