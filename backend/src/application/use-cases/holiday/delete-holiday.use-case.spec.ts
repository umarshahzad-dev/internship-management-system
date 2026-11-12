import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Holiday } from '../../../domain/entities/holiday.entity';
import { DeleteHolidayUseCase } from './delete-holiday.use-case';

describe('DeleteHolidayUseCase', () => {
  it('looks up an existing holiday before deleting it by id', async () => {
    const holiday = new Holiday(
      'holiday-1', 'department-1', new Date('2026-12-25T00:00:00.000Z'), 'Winter break',
      new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-02T00:00:00.000Z'),
    );
    const repository = {
      findById: vi.fn().mockResolvedValue(holiday),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    await expect(new DeleteHolidayUseCase(repository).execute('holiday-1')).resolves.toBeUndefined();

    expect(repository.findById).toHaveBeenCalledWith('holiday-1');
    expect(repository.delete).toHaveBeenCalledWith('holiday-1');
    expect(repository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(repository.delete.mock.invocationCallOrder[0]);
  });

  it('preserves missing-holiday behavior and skips deletion', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), delete: vi.fn() };

    await expect(new DeleteHolidayUseCase(repository).execute('missing'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Holiday not found', 404));

    expect(repository.findById).toHaveBeenCalledWith('missing');
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
