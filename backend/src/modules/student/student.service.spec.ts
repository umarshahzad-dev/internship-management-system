import { describe, expect, it, vi } from 'vitest';
import { StudentService } from './student.service';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { StudentDashboardService } from './student-dashboard.service';

describe('StudentService dashboard', () => {
  const studentId = 'student-1';
  const departmentId = 'department-1';
  const now = new Date('2026-11-11T10:00:00.000Z');

  function createService() {
    const userRepo = { findOne: vi.fn() };
    const internshipRepo = { findOne: vi.fn(), find: vi.fn() };
    const holidayRepo = { find: vi.fn().mockResolvedValue([]) };
    const dailyLogRepo = { count: vi.fn().mockResolvedValue(0) };
    const evaluationRepo = { findOne: vi.fn().mockResolvedValue(null) };
    const historyRepo = { findOne: vi.fn().mockResolvedValue(null) };
    const tokenRepo = { findOne: vi.fn().mockResolvedValue(null) };
    const announcementRepo = { find: vi.fn().mockResolvedValue([]) };
    const calendarRepo = { find: vi.fn().mockResolvedValue([]) };
    const workingDaysCalc = {
      calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 0 }),
    };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const dashboardService = new StudentDashboardService(
      userRepo as any,
      internshipRepo as any,
      holidayRepo as any,
      dailyLogRepo as any,
      evaluationRepo as any,
      historyRepo as any,
      tokenRepo as any,
      announcementRepo as any,
      calendarRepo as any,
      workingDaysCalc as any,
      dateProvider as any,
    );

    const service = new StudentService(
      internshipRepo as any,
      dailyLogRepo as any,
      {} as any,
      userRepo as any,
      {} as any,
      {} as any,
      calendarRepo as any,
      holidayRepo as any,
      tokenRepo as any,
      evaluationRepo as any,
      historyRepo as any,
      announcementRepo as any,
      workingDaysCalc as any,
      {} as any,
      {} as any,
      dateProvider as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      dashboardService,
    );

    return {
      service,
      userRepo,
      internshipRepo,
      holidayRepo,
      dailyLogRepo,
      evaluationRepo,
      historyRepo,
      tokenRepo,
      announcementRepo,
      calendarRepo,
      workingDaysCalc,
      dashboardService,
    };
  }

  it('returns the existing not-found response when the student record is missing', async () => {
    const { service, userRepo, internshipRepo } = createService();
    userRepo.findOne.mockResolvedValue(null);

    await expect(service.getDashboard(studentId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'Öğrenci bulunamadı',
    });
    expect(internshipRepo.findOne).not.toHaveBeenCalled();
  });

  it('returns the student history, announcements, calendar, and matching term unchanged', async () => {
    const {
      service,
      userRepo,
      internshipRepo,
      announcementRepo,
      calendarRepo,
      holidayRepo,
    } = createService();
    userRepo.findOne.mockResolvedValue({ departmentId });
    internshipRepo.findOne.mockResolvedValue(null);
    internshipRepo.find.mockResolvedValue([
      {
        id: 'completed-1',
        status: InternshipStatus.COMPLETED,
        company: { name: 'Company A' },
        startDate: '2026-06-01',
        endDate: '2026-06-20',
      },
      {
        id: 'rejected-1',
        status: InternshipStatus.REJECTED,
        company: null,
        startDate: '2026-07-01',
        endDate: '2026-07-10',
      },
    ]);
    announcementRepo.find.mockResolvedValue([
      { id: 'announcement-1', title: 'Notice', content: 'Content', createdAt: now },
    ]);
    calendarRepo.find.mockResolvedValue([
      {
        id: 'term-1',
        termName: 'Fall',
        applicationStart: '2026-11-01T00:00:00.000Z',
        applicationEnd: '2026-11-20T00:00:00.000Z',
        internshipStart: '2027-01-01T00:00:00.000Z',
        internshipEnd: '2027-02-01T00:00:00.000Z',
      },
    ]);
    holidayRepo.find.mockResolvedValue([
      { id: 'holiday-1', name: 'Holiday', holidayDate: '2026-11-15' },
    ]);

    await expect(service.getDashboard(studentId)).resolves.toMatchObject({
      activeInternship: null,
      history: [
        {
          id: 'completed-1',
          status: InternshipStatus.COMPLETED,
          companyName: 'Company A',
          startDate: '2026-06-01',
          endDate: '2026-06-20',
          outcome: 'PASS',
        },
        {
          id: 'rejected-1',
          status: InternshipStatus.REJECTED,
          companyName: 'Belirtilmedi',
          startDate: '2026-07-01',
          endDate: '2026-07-10',
          outcome: 'FAIL',
        },
      ],
      announcements: [{ id: 'announcement-1', title: 'Notice', content: 'Content', createdAt: now }],
      upcomingCalendar: {
        terms: [
          {
            id: 'term-1',
            termName: 'Fall',
            applicationStart: '2026-11-01',
            applicationEnd: '2026-11-20',
            internshipStart: '2027-01-01',
            internshipEnd: '2027-02-01',
          },
        ],
        holidays: [{ id: 'holiday-1', name: 'Holiday', date: '2026-11-15' }],
        activeWindow: {
          termName: 'Fall',
          applicationStart: '2026-11-01',
          applicationEnd: '2026-11-20',
        },
      },
    });
    expect(internshipRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ order: { createdAt: 'DESC' } }),
    );
    expect(announcementRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ take: 5, order: { createdAt: 'DESC' } }),
    );
  });

  it('marks an ongoing internship ready when logged days meet calculated working days', async () => {
    const {
      service,
      userRepo,
      internshipRepo,
      dailyLogRepo,
      workingDaysCalc,
    } = createService();
    const startDate = '2026-11-02';
    const endDate = '2026-11-04';
    userRepo.findOne.mockResolvedValue({ departmentId });
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-1',
      studentId,
      departmentId,
      status: InternshipStatus.ONGOING,
      startDate,
      endDate,
      company: { name: 'Company B', isVerified: true },
    });
    internshipRepo.find.mockResolvedValue([]);
    workingDaysCalc.calculate.mockReturnValue({ workingDays: [], workingDaysCount: 2 });
    dailyLogRepo.count.mockResolvedValue(2);

    const dashboard = await service.getDashboard(studentId);

    expect(dashboard.activeInternship).toMatchObject({
      id: 'internship-1',
      status: InternshipStatus.ONGOING,
      totalWorkingDays: 2,
      companyName: 'Company B',
      companyIsVerified: true,
      nextAction: 'LOGBOOK_READY',
      revisionNote: null,
      employerEvaluationStatus: null,
      employerTokenExpiresAt: null,
    });
    expect(dailyLogRepo.count).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
  });
});
