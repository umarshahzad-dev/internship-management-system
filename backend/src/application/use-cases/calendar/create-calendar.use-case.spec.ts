import { describe, expect, it, vi } from 'vitest';
import { CreateCalendarUseCase } from './create-calendar.use-case';

describe('CreateCalendarUseCase', () => {
  it('creates a UUID calendar with one timestamp and returns the existing date projection', async () => {
    const now = new Date('2026-04-03T10:11:12.000Z');
    const savedCalendar = {
      id: 'saved-calendar-id',
      termName: '2026 Summer',
      applicationStart: new Date('2026-04-01T00:00:00.000Z'),
      applicationEnd: new Date('2026-05-01T00:00:00.000Z'),
      internshipStart: new Date('2026-06-01T00:00:00.000Z'),
      internshipEnd: new Date('2026-08-01T00:00:00.000Z'),
      createdAt: now,
      updatedAt: now,
    };
    const calendarRepository = { create: vi.fn().mockResolvedValue(savedCalendar) };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };

    const result = await new CreateCalendarUseCase(calendarRepository, dateProvider).execute({
      termName: '  2026 Summer  ',
      applicationStart: savedCalendar.applicationStart,
      applicationEnd: savedCalendar.applicationEnd,
      internshipStart: savedCalendar.internshipStart,
      internshipEnd: savedCalendar.internshipEnd,
    });

    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(calendarRepository.create).toHaveBeenCalledOnce();
    const created = calendarRepository.create.mock.calls[0][0];
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(created.termName).toBe('2026 Summer');
    expect(created.createdAt).toBe(now);
    expect(created.updatedAt).toBe(now);
    expect(result).toEqual({
      id: 'saved-calendar-id',
      termName: '2026 Summer',
      applicationStart: '2026-04-01',
      applicationEnd: '2026-05-01',
      internshipStart: '2026-06-01',
      internshipEnd: '2026-08-01',
    });
  });
});
