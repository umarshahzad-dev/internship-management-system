import { describe, expect, it, vi } from 'vitest';
import { In, IsNull } from 'typeorm';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { ACTIVE_STATUSES } from '../../modules/student/student-active-statuses';
import { TypeOrmStudentDashboardQueryRepository } from './typeorm-student-dashboard-query.repository';

function createAdapter() {
  const users = { findOne: vi.fn() };
  const internships = { findOne: vi.fn(), find: vi.fn() };
  const holidays = { find: vi.fn() };
  const dailyLogs = { count: vi.fn() };
  const evaluations = { findOne: vi.fn() };
  const history = { findOne: vi.fn() };
  const tokens = { findOne: vi.fn() };
  const announcements = { find: vi.fn() };
  const calendar = { find: vi.fn() };
  const repository = new TypeOrmStudentDashboardQueryRepository(
    users as never,
    internships as never,
    holidays as never,
    dailyLogs as never,
    evaluations as never,
    history as never,
    tokens as never,
    announcements as never,
    calendar as never,
  );
  return { repository, users, internships, holidays, dailyLogs, evaluations, history, tokens, announcements, calendar };
}

describe('TypeOrmStudentDashboardQueryRepository', () => {
  it('loads the student with the department relation', async () => {
    const { repository, users } = createAdapter();
    const student = { id: 'student-1' };
    users.findOne.mockResolvedValue(student);

    await expect(repository.findStudent('student-1')).resolves.toBe(student);
    expect(users.findOne).toHaveBeenCalledWith({
      where: { id: 'student-1' },
      relations: { department: true },
    });
  });

  it('loads the newest active internship with its company', async () => {
    const { repository, internships } = createAdapter();
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findActiveInternship('student-1', ACTIVE_STATUSES)).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { studentId: 'student-1', status: In([...ACTIVE_STATUSES]) },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('loads department and global working holidays without adding an order', async () => {
    const { repository, holidays } = createAdapter();

    await repository.findWorkingHolidays('department-1');
    expect(holidays.find).toHaveBeenCalledWith({
      where: [{ departmentId: 'department-1' }, { departmentId: IsNull() }],
    });
    await repository.findWorkingHolidays(null);
    expect(holidays.find).toHaveBeenLastCalledWith({ where: [{ departmentId: IsNull() }] });
  });

  it('counts logs for the internship', async () => {
    const { repository, dailyLogs } = createAdapter();
    dailyLogs.count.mockResolvedValue(4);

    await expect(repository.countDailyLogs('internship-1')).resolves.toBe(4);
    expect(dailyLogs.count).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
  });

  it('loads the active non-superseded evaluation by internship id', async () => {
    const { repository, evaluations } = createAdapter();
    const evaluation = { id: 'evaluation-1' };
    evaluations.findOne.mockResolvedValue(evaluation);

    await expect(repository.findEvaluation('internship-1')).resolves.toBe(evaluation);
    expect(evaluations.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
  });

  it('loads the newest revision history row', async () => {
    const { repository, history } = createAdapter();
    const revision = { reason: 'Please revise' };
    history.findOne.mockResolvedValue(revision);

    await expect(repository.findLatestRevision('internship-1')).resolves.toBe(revision);
    expect(history.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', toStatus: InternshipStatus.REVISION_REQUESTED },
      order: { changedAt: 'DESC' },
    });
  });

  it('loads the newest employer evaluation token', async () => {
    const { repository, tokens } = createAdapter();
    const token = { isUsed: false };
    tokens.findOne.mockResolvedValue(token);

    await expect(repository.findLatestEvaluationToken('internship-1')).resolves.toBe(token);
    expect(tokens.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    });
  });

  it('loads terminal internship history with company ordered newest first', async () => {
    const { repository, internships } = createAdapter();
    const rows = [{ id: 'internship-old' }];
    const statuses = [
      InternshipStatus.COMPLETED,
      InternshipStatus.REJECTED,
      InternshipStatus.CANCELLED,
      InternshipStatus.WITHDRAWN,
    ];
    internships.find.mockResolvedValue(rows);

    await expect(repository.findHistory('student-1', statuses)).resolves.toBe(rows);
    expect(internships.find).toHaveBeenCalledWith({
      where: { studentId: 'student-1', status: In(statuses) },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('loads active department and global announcements with the five-row limit', async () => {
    const { repository, announcements } = createAdapter();

    await repository.findActiveAnnouncements('department-1');
    expect(announcements.find).toHaveBeenCalledWith({
      where: [
        { isActive: true, departmentId: 'department-1' },
        { isActive: true, departmentId: IsNull() },
      ],
      order: { createdAt: 'DESC' },
      take: 5,
    });
    await repository.findActiveAnnouncements(null);
    expect(announcements.find).toHaveBeenLastCalledWith({
      where: [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
      take: 5,
    });
  });

  it('loads calendar terms and department/global holidays in their existing order', async () => {
    const { repository, calendar, holidays } = createAdapter();
    const terms = [{ id: 'term-1' }];
    const dates = [{ id: 'holiday-1' }];
    calendar.find.mockResolvedValue(terms);
    holidays.find.mockResolvedValue(dates);

    await expect(repository.findCalendarTerms()).resolves.toBe(terms);
    expect(calendar.find).toHaveBeenCalledWith({ order: { applicationStart: 'ASC' } });
    await expect(repository.findCalendarHolidays('department-1')).resolves.toBe(dates);
    expect(holidays.find).toHaveBeenCalledWith({
      where: [{ departmentId: 'department-1' }, { departmentId: IsNull() }],
      order: { holidayDate: 'ASC' },
    });
  });
});
