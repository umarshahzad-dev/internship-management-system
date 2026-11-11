import { describe, expect, it, vi } from 'vitest';
import { StudentCalendarService } from './student-calendar.service';

const now = new Date('2026-06-15T12:00:00.000Z');

function createService(options: {
  student?: { departmentId?: string | null } | null;
  terms?: Array<Record<string, any>>;
  holidays?: Array<Record<string, any>>;
} = {}) {
  const userRepository = {
    findOne: vi.fn().mockResolvedValue(options.student === undefined
      ? { departmentId: 'department-1' }
      : options.student),
  };
  const calendarRepository = {
    find: vi.fn().mockResolvedValue(options.terms ?? []),
  };
  const holidayRepository = {
    find: vi.fn().mockResolvedValue(options.holidays ?? []),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };

  return {
    service: new StudentCalendarService(
      userRepository as never,
      calendarRepository as never,
      holidayRepository as never,
      dateProvider as never,
    ),
    userRepository,
    calendarRepository,
    holidayRepository,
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
    const { service, calendarRepository, holidayRepository } = createService({ terms: [term], holidays: [holiday] });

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
    expect(calendarRepository.find).toHaveBeenCalledWith({ order: { applicationStart: 'ASC' } });
    expect(holidayRepository.find).toHaveBeenCalledWith({
      where: [{ departmentId: 'department-1' }, { departmentId: expect.anything() }],
      order: { holidayDate: 'ASC' },
    });
  });

  it('uses only global holidays when the student is missing or has no department', async () => {
    for (const student of [null, {}, { departmentId: null }]) {
      const { service, holidayRepository } = createService({ student });

      await expect(service.getCalendar('student-1')).resolves.toMatchObject({
        terms: [],
        holidays: [],
        activeWindow: null,
      });
      expect(holidayRepository.find).toHaveBeenCalledWith({
        where: [{ departmentId: expect.anything() }],
        order: { holidayDate: 'ASC' },
      });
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
