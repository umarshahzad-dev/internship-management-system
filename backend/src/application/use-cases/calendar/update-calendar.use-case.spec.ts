import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { UpdateCalendarUseCase } from './update-calendar.use-case';

const existingCalendar = () => ({
  id: 'calendar-1',
  termName: '2026 Summer',
  applicationStart: new Date('2026-04-01T00:00:00.000Z'),
  applicationEnd: new Date('2026-05-01T00:00:00.000Z'),
  internshipStart: new Date('2026-06-01T00:00:00.000Z'),
  internshipEnd: new Date('2026-08-01T00:00:00.000Z'),
  createdAt: new Date('2025-01-01T00:00:00.000Z'),
  updatedAt: new Date('2025-01-01T00:00:00.000Z'),
});

describe('UpdateCalendarUseCase', () => {
  it('preserves omitted values and creation time, updates timestamp, and maps saved dates', async () => {
    const existing = existingCalendar();
    const now = new Date('2026-04-03T10:11:12.000Z');
    const calendarRepository = {
      findById: vi.fn().mockResolvedValue(existing),
      update: vi.fn().mockImplementation(async (calendar) => calendar),
    };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const newApplicationStart = new Date('2026-03-15T00:00:00.000Z');

    const result = await new UpdateCalendarUseCase(calendarRepository, dateProvider).execute({
      calendarId: 'calendar-1',
      applicationStart: newApplicationStart,
    });

    expect(calendarRepository.findById).toHaveBeenCalledWith('calendar-1');
    expect(dateProvider.now).toHaveBeenCalledOnce();
    const updated = calendarRepository.update.mock.calls[0][0];
    expect(updated.id).toBe(existing.id);
    expect(updated.termName).toBe(existing.termName);
    expect(updated.applicationStart).toBe(newApplicationStart);
    expect(updated.applicationEnd).toBe(existing.applicationEnd);
    expect(updated.internshipStart).toBe(existing.internshipStart);
    expect(updated.internshipEnd).toBe(existing.internshipEnd);
    expect(updated.createdAt).toBe(existing.createdAt);
    expect(updated.updatedAt).toBe(now);
    expect(result).toEqual({
      id: 'calendar-1',
      termName: '2026 Summer',
      applicationStart: '2026-03-15',
      applicationEnd: '2026-05-01',
      internshipStart: '2026-06-01',
      internshipEnd: '2026-08-01',
    });
  });

  it('preserves the not-found error and skips clock/update calls when absent', async () => {
    const calendarRepository = {
      findById: vi.fn().mockResolvedValue(null),
      update: vi.fn(),
    };
    const dateProvider = { now: vi.fn() };

    await expect(new UpdateCalendarUseCase(calendarRepository, dateProvider).execute({
      calendarId: 'missing',
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Calendar not found', 404));

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(calendarRepository.update).not.toHaveBeenCalled();
  });
});
