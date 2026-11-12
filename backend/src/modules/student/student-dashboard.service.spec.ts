import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { In, IsNull } from 'typeorm';
import { StudentDashboardService } from './student-dashboard.service';

const now = new Date('2026-06-15T12:00:00.000Z');
const workingDayCount = 3;

function createService(options: {
  student?: Record<string, unknown> | null;
  activeInternship?: Record<string, unknown> | null;
  history?: Array<Record<string, unknown>>;
  announcements?: Array<Record<string, unknown>>;
  terms?: Array<Record<string, unknown>>;
  holidays?: Array<Record<string, unknown>>;
} = {}) {
  const student = options.student === undefined
    ? { id: 'student-1', departmentId: 'department-1', department: { id: 'department-1' } }
    : options.student;
  const userRepository = { findOne: vi.fn().mockResolvedValue(student) };
  const internshipRepository = {
    findOne: vi.fn().mockResolvedValue(options.activeInternship ?? null),
    find: vi.fn().mockResolvedValue(options.history ?? []),
  };
  const holidayRepository = { find: vi.fn().mockResolvedValue(options.holidays ?? []) };
  const dailyLogRepository = { count: vi.fn().mockResolvedValue(0) };
  const evaluationRepository = { findOne: vi.fn().mockResolvedValue(null) };
  const historyRepository = { findOne: vi.fn().mockResolvedValue(null) };
  const tokenRepository = { findOne: vi.fn().mockResolvedValue(null) };
  const announcementRepository = { find: vi.fn().mockResolvedValue(options.announcements ?? []) };
  const calendarRepository = { find: vi.fn().mockResolvedValue(options.terms ?? []) };
  const workingDaysCalculator = {
    calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: workingDayCount }),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };

  const dashboardRepository = {
    findStudent: (id: string) => userRepository.findOne({ where: { id }, relations: { department: true } }),
    findActiveInternship: (studentId: string, statuses: readonly InternshipStatus[]) => internshipRepository.findOne({
      where: { studentId, status: In([...statuses]) },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    }),
    findWorkingHolidays: (departmentId: string | null) => holidayRepository.find({
      where: departmentId
        ? [{ departmentId }, { departmentId: IsNull() }]
        : [{ departmentId: IsNull() }],
    }),
    countDailyLogs: (internshipId: string) => dailyLogRepository.count({ where: { internshipId } }),
    findEvaluation: (internshipId: string) => evaluationRepository.findOne({ where: { internshipId } }),
    findLatestRevision: (internshipId: string) => historyRepository.findOne({
      where: { internshipId, toStatus: InternshipStatus.REVISION_REQUESTED },
      order: { changedAt: 'DESC' },
    }),
    findLatestEvaluationToken: (internshipId: string) => tokenRepository.findOne({
      where: { internshipId, tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    }),
    findHistory: (studentId: string, statuses: readonly InternshipStatus[]) => internshipRepository.find({
      where: { studentId, status: In([...statuses]) },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    }),
    findActiveAnnouncements: (departmentId: string | null) => announcementRepository.find({
      where: departmentId
        ? [
            { isActive: true, departmentId },
            { isActive: true, departmentId: IsNull() },
          ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
      take: 5,
    }),
    findCalendarTerms: () => calendarRepository.find({ order: { applicationStart: 'ASC' } }),
    findCalendarHolidays: (departmentId: string | null) => holidayRepository.find({
      where: departmentId
        ? [{ departmentId }, { departmentId: IsNull() }]
        : [{ departmentId: IsNull() }],
      order: { holidayDate: 'ASC' },
    }),
  };

  return {
    service: new StudentDashboardService(
      dashboardRepository as never,
      workingDaysCalculator as never,
      dateProvider as never,
    ),
    userRepository,
    internshipRepository,
    holidayRepository,
    dailyLogRepository,
    evaluationRepository,
    historyRepository,
    tokenRepository,
    announcementRepository,
    calendarRepository,
    workingDaysCalculator,
    dateProvider,
  };
}

function makeActiveInternship(status: InternshipStatus) {
  return {
    id: 'internship-1',
    status,
    startDate: new Date('2026-06-01T00:00:00.000Z'),
    endDate: new Date('2026-06-30T00:00:00.000Z'),
    company: { name: 'Example Company', isVerified: true },
    academicNote: null,
  };
}

describe('StudentDashboardService', () => {
  it('returns the current student dashboard projection and preserves the source query scopes', async () => {
    const activeInternship = makeActiveInternship(InternshipStatus.ONGOING);
    const history = [{
      id: 'internship-old',
      status: InternshipStatus.REJECTED,
      company: { name: 'Past Company' },
      startDate: new Date('2025-06-01T00:00:00.000Z'),
      endDate: new Date('2025-06-30T00:00:00.000Z'),
    }];
    const announcements = [{
      id: 'announcement-1',
      title: 'Notice',
      content: 'Read this notice',
      createdAt: new Date('2026-06-14T10:00:00.000Z'),
    }];
    const terms = [{
      id: 'term-1',
      termName: 'Summer 2026',
      applicationStart: new Date('2026-06-01T00:00:00.000Z'),
      applicationEnd: new Date('2026-06-30T23:59:59.999Z'),
      internshipStart: new Date('2026-07-01T00:00:00.000Z'),
      internshipEnd: new Date('2026-08-15T00:00:00.000Z'),
    }];
    const holidays = [{
      id: 'holiday-1',
      name: 'Holiday',
      holidayDate: new Date('2026-07-15T00:00:00.000Z'),
    }];
    const { service, internshipRepository, holidayRepository, dailyLogRepository, announcementRepository, calendarRepository } =
      createService({ activeInternship, history, announcements, terms, holidays });

    await expect(service.getDashboard('student-1')).resolves.toEqual({
      activeInternship: {
        id: 'internship-1',
        status: InternshipStatus.ONGOING,
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        totalWorkingDays: workingDayCount,
        companyName: 'Example Company',
        companyIsVerified: true,
        nextAction: 'START_LOGGING',
        revisionNote: null,
        employerEvaluationStatus: null,
        employerTokenExpiresAt: null,
      },
      history: [{
        id: 'internship-old',
        status: InternshipStatus.REJECTED,
        companyName: 'Past Company',
        startDate: '2025-06-01',
        endDate: '2025-06-30',
        outcome: 'FAIL',
      }],
      announcements,
      upcomingCalendar: {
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
          termName: 'Summer 2026',
          applicationStart: '2026-06-01',
          applicationEnd: '2026-06-30',
        },
      },
    });

    expect(internshipRepository.findOne).toHaveBeenCalledWith({
      where: { studentId: 'student-1', status: expect.anything() },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
    expect(internshipRepository.find).toHaveBeenCalledWith({
      where: { studentId: 'student-1', status: expect.anything() },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
    expect(holidayRepository.find).toHaveBeenNthCalledWith(1, {
      where: [{ departmentId: 'department-1' }, { departmentId: expect.anything() }],
    });
    expect(holidayRepository.find).toHaveBeenNthCalledWith(2, {
      where: [{ departmentId: 'department-1' }, { departmentId: expect.anything() }],
      order: { holidayDate: 'ASC' },
    });
    expect(dailyLogRepository.count).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
    expect(announcementRepository.find).toHaveBeenCalledWith({
      where: [
        { isActive: true, departmentId: 'department-1' },
        { isActive: true, departmentId: expect.anything() },
      ],
      order: { createdAt: 'DESC' },
      take: 5,
    });
    expect(calendarRepository.find).toHaveBeenCalledWith({ order: { applicationStart: 'ASC' } });
  });

  it.each([
    [InternshipStatus.DRAFT, 'UPLOAD_DOCUMENTS'],
    [InternshipStatus.APPLIED, 'UPLOAD_DOCUMENTS'],
    [InternshipStatus.REVISION, 'UPLOAD_DOCUMENTS'],
    [InternshipStatus.PENDING_EMPLOYER, 'UPLOAD_DOCUMENTS'],
    [InternshipStatus.APPROVED, 'UPLOAD_DOCUMENTS'],
    [InternshipStatus.REVISION_REQUESTED, 'REVISION_REQUIRED'],
    [InternshipStatus.PENDING_COMMISSION, 'WAIT_FOR_COMMISSION'],
    [InternshipStatus.APPROVED_PENDING_SGK, 'WAIT_FOR_SGK'],
    [InternshipStatus.ONGOING, 'START_LOGGING'],
    [InternshipStatus.PENDING_EVALUATION, 'WAIT_FOR_EMPLOYER'],
    [InternshipStatus.EVALUATION, 'WAIT_FOR_EMPLOYER'],
    [InternshipStatus.GRADED, 'WAIT_FOR_GRADING'],
  ] as const)('maps %s to the existing next action %s', async (status, nextAction) => {
    const { service } = createService({ activeInternship: makeActiveInternship(status) });

    await expect(service.getDashboard('student-1')).resolves.toMatchObject({
      activeInternship: { status, nextAction },
    });
  });

  it('uses the existing logbook threshold and evaluation record to refine next action', async () => {
    const ongoing = createService({ activeInternship: makeActiveInternship(InternshipStatus.ONGOING) });
    ongoing.dailyLogRepository.count.mockResolvedValue(workingDayCount);
    await expect(ongoing.service.getDashboard('student-1')).resolves.toMatchObject({
      activeInternship: { nextAction: 'LOGBOOK_READY' },
    });

    const evaluating = createService({ activeInternship: makeActiveInternship(InternshipStatus.EVALUATION) });
    evaluating.evaluationRepository.findOne.mockResolvedValue({ id: 'evaluation-1' });
    await expect(evaluating.service.getDashboard('student-1')).resolves.toMatchObject({
      activeInternship: { nextAction: 'WAIT_FOR_GRADING' },
    });
    expect(evaluating.evaluationRepository.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
    });
  });

  it('uses the academic note before revision history and maps the latest evaluation token', async () => {
    const activeInternship = {
      ...makeActiveInternship(InternshipStatus.REVISION_REQUESTED),
      academicNote: 'Current academic note',
    };
    const { service, historyRepository, tokenRepository } = createService({ activeInternship });
    tokenRepository.findOne.mockResolvedValue({
      createdAt: new Date('2026-06-14T10:00:00.000Z'),
      expiresAt: new Date('2026-06-16T10:00:00.000Z'),
      isUsed: false,
    });

    await expect(service.getDashboard('student-1')).resolves.toMatchObject({
      activeInternship: {
        nextAction: 'REVISION_REQUIRED',
        revisionNote: 'Current academic note',
        employerEvaluationStatus: 'PENDING',
        employerTokenExpiresAt: '2026-06-16T10:00:00.000Z',
      },
    });
    expect(historyRepository.findOne).not.toHaveBeenCalled();
    expect(tokenRepository.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    });
  });

  it('falls back to revision history when the academic note is empty and catches working-day calculation errors', async () => {
    const { service, historyRepository, workingDaysCalculator } = createService({
      activeInternship: makeActiveInternship(InternshipStatus.REVISION_REQUESTED),
    });
    historyRepository.findOne.mockResolvedValue({ reason: 'Add the missing details' });
    workingDaysCalculator.calculate.mockImplementation(() => { throw new Error('Invalid range'); });

    await expect(service.getDashboard('student-1')).resolves.toMatchObject({
      activeInternship: {
        totalWorkingDays: 0,
        revisionNote: 'Add the missing details',
      },
    });
    expect(historyRepository.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', toStatus: InternshipStatus.REVISION_REQUESTED },
      order: { changedAt: 'DESC' },
    });
  });

  it('fails with the existing not-found error when the student row is missing', async () => {
    const { service, internshipRepository } = createService({ student: null });

    await expect(service.getDashboard('student-1')).rejects.toThrow('Öğrenci bulunamadı');
    expect(internshipRepository.findOne).not.toHaveBeenCalled();
  });
});
