import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Holiday } from '../../../domain/entities/holiday.entity';
import { UpdateHolidayUseCase } from './update-holiday.use-case';

const existingHoliday = () => new Holiday(
  'holiday-1', 'department-1', new Date('2026-12-25T00:00:00.000Z'), 'Winter break',
  new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-02T00:00:00.000Z'),
);

describe('UpdateHolidayUseCase', () => {
  it('preserves omitted values, allows null department, and updates the timestamp', async () => {
    const current = existingHoliday();
    const now = new Date('2026-11-12T10:00:00.000Z');
    const newDate = new Date('2026-12-24T00:00:00.000Z');
    const repository = {
      findById: vi.fn().mockResolvedValue(current),
      update: vi.fn().mockImplementation(async (holiday) => holiday),
    };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new UpdateHolidayUseCase(repository, dates).execute({
      holidayId: 'holiday-1', departmentId: null, holidayDate: newDate,
    });

    expect(repository.findById).toHaveBeenCalledWith('holiday-1');
    const updated = repository.update.mock.calls[0][0] as Holiday;
    expect(updated.id).toBe(current.id);
    expect(updated.departmentId).toBeNull();
    expect(updated.holidayDate).toBe(newDate);
    expect(updated.name).toBe(current.name);
    expect(updated.createdAt).toBe(current.createdAt);
    expect(updated.updatedAt).toBe(now);
    expect(result).toEqual({
      id: 'holiday-1', departmentId: null, holidayDate: '2026-12-24', name: 'Winter break',
    });
  });

  it('preserves missing-holiday behavior and avoids date/write calls', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const dates = { now: vi.fn() };

    await expect(new UpdateHolidayUseCase(repository, dates).execute({ holidayId: 'missing' }))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Holiday not found', 404));
    expect(dates.now).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });
});
