import { describe, expect, it, vi } from 'vitest';
import { ListCalendarsUseCase } from './list-calendars.use-case';

const calendars = [
  {
    id: 'term-2', termName: '2026 Fall',
    applicationStart: new Date('2026-06-01T00:00:00.000Z'),
    applicationEnd: new Date('2026-08-01T00:00:00.000Z'),
    internshipStart: new Date('2026-09-01T00:00:00.000Z'),
    internshipEnd: new Date('2026-12-31T00:00:00.000Z'),
  },
  {
    id: 'term-1', termName: '2026 Spring',
    applicationStart: new Date('2025-12-01T00:00:00.000Z'),
    applicationEnd: new Date('2026-02-01T00:00:00.000Z'),
    internshipStart: new Date('2026-03-01T00:00:00.000Z'),
    internshipEnd: new Date('2026-05-31T00:00:00.000Z'),
  },
  {
    id: 'term-3', termName: '2025 Fall',
    applicationStart: new Date('2025-06-01T00:00:00.000Z'),
    applicationEnd: new Date('2025-08-01T00:00:00.000Z'),
    internshipStart: new Date('2025-09-01T00:00:00.000Z'),
    internshipEnd: new Date('2025-12-31T00:00:00.000Z'),
  },
];

describe('ListCalendarsUseCase', () => {
  it('maps dates, loads from the repository, and sorts descending by default', async () => {
    const calendarRepository = { findByDepartment: vi.fn().mockResolvedValue(calendars) };

    const result = await new ListCalendarsUseCase(calendarRepository).execute();

    expect(calendarRepository.findByDepartment).toHaveBeenCalledOnce();
    expect(result.map((item) => item.id)).toEqual(['term-2', 'term-1', 'term-3']);
    expect(result[0]).toEqual({
      id: 'term-2',
      termName: '2026 Fall',
      applicationStart: '2026-06-01',
      applicationEnd: '2026-08-01',
      internshipStart: '2026-09-01',
      internshipEnd: '2026-12-31',
    });
  });

  it('preserves Turkish-locale case-insensitive term search and year prefix filtering', async () => {
    const calendarRepository = { findByDepartment: vi.fn().mockResolvedValue(calendars) };

    const result = await new ListCalendarsUseCase(calendarRepository).execute({
      search: 'FALL',
      year: '2026',
    });

    expect(result.map((item) => item.id)).toEqual(['term-2']);
  });

  it('sorts ascending only for the exact asc value', async () => {
    const calendarRepository = { findByDepartment: vi.fn().mockResolvedValue(calendars) };

    const result = await new ListCalendarsUseCase(calendarRepository).execute({ sortDir: 'asc' });

    expect(result.map((item) => item.id)).toEqual(['term-3', 'term-1', 'term-2']);
  });
});
