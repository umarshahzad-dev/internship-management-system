import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { CalculateWorkingDaysUseCase } from './calculate-working-days.use-case';

describe('CalculateWorkingDaysUseCase', () => {
  it('counts inclusive UTC weekdays, excludes configured Saturdays, and reports encountered holidays', async () => {
    const startDate = new Date('2026-06-01T14:00:00.000Z'); // Monday
    const endDate = new Date('2026-06-07T11:00:00.000Z'); // Sunday
    const repository = {
      findBetweenDates: vi.fn().mockResolvedValue([
        { holidayDate: new Date('2026-06-03T00:00:00.000Z') },
        { holidayDate: new Date('2026-06-06T00:00:00.000Z') },
      ]),
    };

    const result = await new CalculateWorkingDaysUseCase(repository).execute({
      departmentId: 'department-1', startDate, endDate, includeSaturdays: false,
    });

    expect(repository.findBetweenDates).toHaveBeenCalledWith(startDate, endDate, 'department-1');
    expect(result).toEqual({
      totalDays: 4,
      holidaysEncountered: ['2026-06-03', '2026-06-06'],
    });
    expect(startDate.toISOString()).toBe('2026-06-01T14:00:00.000Z');
    expect(endDate.toISOString()).toBe('2026-06-07T11:00:00.000Z');
  });

  it('counts Saturdays when requested, but still excludes Sundays and holidays', async () => {
    const repository = {
      findBetweenDates: vi.fn().mockResolvedValue([
        { holidayDate: new Date('2026-06-06T00:00:00.000Z') },
      ]),
    };

    const result = await new CalculateWorkingDaysUseCase(repository).execute({
      departmentId: 'department-1',
      startDate: new Date('2026-06-06T00:00:00.000Z'),
      endDate: new Date('2026-06-07T00:00:00.000Z'),
      includeSaturdays: true,
    });

    expect(result).toEqual({ totalDays: 0, holidaysEncountered: ['2026-06-06'] });
  });

  it('rejects reversed ranges before querying holidays', async () => {
    const repository = { findBetweenDates: vi.fn() };

    await expect(new CalculateWorkingDaysUseCase(repository).execute({
      departmentId: 'department-1',
      startDate: new Date('2026-06-02T00:00:00.000Z'),
      endDate: new Date('2026-06-01T00:00:00.000Z'),
      includeSaturdays: false,
    })).rejects.toMatchObject(new DomainException('VALIDATION_ERROR', 'End date cannot be before start date', 400));

    expect(repository.findBetweenDates).not.toHaveBeenCalled();
  });
});
