import { describe, expect, it, vi } from 'vitest';
import { Holiday } from '../../../domain/entities/holiday.entity';
import { CreateHolidayUseCase } from './create-holiday.use-case';

describe('CreateHolidayUseCase', () => {
  it('creates a UUID holiday with one timestamp and returns its normalized projection', async () => {
    const now = new Date('2026-11-12T10:00:00.000Z');
    const holidayDate = new Date('2026-12-25T00:00:00.000Z');
    const repository = { create: vi.fn().mockImplementation(async (holiday) => holiday) };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new CreateHolidayUseCase(repository, dates).execute({
      departmentId: 'department-1', holidayDate, name: '  Winter break  ',
    });

    expect(dates.now).toHaveBeenCalledOnce();
    const created = repository.create.mock.calls[0][0] as Holiday;
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(created.departmentId).toBe('department-1');
    expect(created.holidayDate).toBe(holidayDate);
    expect(created.name).toBe('Winter break');
    expect(created.createdAt).toBe(now);
    expect(created.updatedAt).toBe(now);
    expect(result).toEqual({
      id: created.id, departmentId: 'department-1', holidayDate: '2026-12-25', name: 'Winter break',
    });
  });

  it('preserves global holiday department as null', async () => {
    const repository = { create: vi.fn().mockImplementation(async (holiday) => holiday) };
    const dates = { now: vi.fn().mockReturnValue(new Date('2026-11-12T10:00:00.000Z')) };

    const result = await new CreateHolidayUseCase(repository, dates).execute({
      departmentId: null, holidayDate: new Date('2026-12-25T00:00:00.000Z'), name: 'Holiday',
    });

    expect(result.departmentId).toBeNull();
  });
});
