import { describe, expect, it, vi } from 'vitest';
import { StudentCalendarService } from './student-calendar.service';

const now = new Date('2026-06-15T12:00:00.000Z');

function createService(options: {
  student?: { departmentId?: string | null } | null;
  terms?: Array<Record<string, any>>;
  holidays?: Array<Record<string, any>>;
} = {}) {
  const student = options.student === undefined ? { departmentId: 'department-1' } : options.student;
  const calendarRepository = {
    findStudentDepartmentId: vi.fn().mockResolvedValue(student?.departmentId ?? null),
    findTerms: vi.fn().mockResolvedValue(options.terms ?? []),
    findHolidays: vi.fn().mockResolvedValue(options.holidays ?? []),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };

  return {
    service: new StudentCalendarService(
      calendarRepository as never,
      dateProvider as never,
    ),
    calendarRepository,
    dateProvider,
  };
}

describe('StudentCalendarService', () => {
  it('queries terms in application order and department plus global holidays', async () => {
    const term = {
      id: 'term-1',
      termName: 'Summer 2026',
      applicationStart: '2026-06-01T00:00:00.000Z',
      applicationEnd: '2026-06-30T23:59:59.999Z',
      internshipStart: '2026-07-01T00:00:00.000Z',
      internshipEnd: '2026-08-15T00:00:00.000Z',
    };
    const holiday = { id: 'holiday-1', name: 'Holiday', holidayDate: '2026-07-15T00:00:00.000Z' };
    const { service, calendarRepository } = createService({ terms: [term], holidays: [holiday] });

    await expect(service.getCalendar('student-1')).resolves.toEqual({
      terms: [{
        id: 'term-1',
        termName: 'Summer 2026',
        applicationStart: '2026-06-01',
        applicationEnd: '2026-06-30',
        internshipStart: '2026-07-01',
        internshipEnd: '2026-08-15',
      }],
      holidays: [{ id: 'holiday-1', name: 'Holiday', date: '2026-07-15' }],
      activeWindow: {
        id: 'term-1',
        termName: 'Summer 2026',
        applicationStart: '2026-06-01',
        applicationEnd: '2026-06-30',
        internshipStart: '2026-07-01',
        internshipEnd: '2026-08-15',
      },
    });
    expect(calendarRepository.findStudentDepartmentId).toHaveBeenCalledWith('student-1');
    expect(calendarRepository.findTerms).toHaveBeenCalledOnce();
    expect(calendarRepository.findHolidays).toHaveBeenCalledWith('department-1');
  });

  it('uses only global holidays when the student is missing or has no department', async () => {
    for (const student of [null, {}, { departmentId: null }]) {
      const { service, calendarRepository } = createService({ student });

      await expect(service.getCalendar('student-1')).resolves.toMatchObject({
        terms: [],
        holidays: [],
        activeWindow: null,
      });
      expect(calendarRepository.findHolidays).toHaveBeenCalledWith(null);
    }
  });

  it('returns no active window when the current time is outside every term', async () => {
    const { service, dateProvider } = createService({
      terms: [{
        id: 'past-term',
        termName: 'Past',
        applicationStart: '2026-05-01T00:00:00.000Z',
        applicationEnd: '2026-05-31T23:59:59.999Z',
        internshipStart: '2026-06-01T00:00:00.000Z',
        internshipEnd: '2026-06-30T00:00:00.000Z',
      }],
    });

    await expect(service.getCalendar('student-1')).resolves.toMatchObject({ activeWindow: null });
    expect(dateProvider.now).toHaveBeenCalledOnce();
  });
});
