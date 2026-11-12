import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DeleteCalendarUseCase } from './delete-calendar.use-case';

describe('DeleteCalendarUseCase', () => {
  it('checks for the calendar before deleting it', async () => {
    const calendarRepository = {
      findById: vi.fn().mockResolvedValue({ id: 'calendar-1' }),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    await expect(new DeleteCalendarUseCase(calendarRepository).execute('calendar-1'))
      .resolves.toBeUndefined();

    expect(calendarRepository.findById).toHaveBeenCalledWith('calendar-1');
    expect(calendarRepository.delete).toHaveBeenCalledWith('calendar-1');
    expect(calendarRepository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(calendarRepository.delete.mock.invocationCallOrder[0]);
  });

  it('preserves the not-found error and does not delete a missing calendar', async () => {
    const calendarRepository = {
      findById: vi.fn().mockResolvedValue(null),
      delete: vi.fn(),
    };

    await expect(new DeleteCalendarUseCase(calendarRepository).execute('missing'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Calendar not found', 404));

    expect(calendarRepository.delete).not.toHaveBeenCalled();
  });
});
