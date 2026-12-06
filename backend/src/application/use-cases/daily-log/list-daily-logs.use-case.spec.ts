import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { ListDailyLogsUseCase } from './list-daily-logs.use-case';

const internship = (overrides: Record<string, unknown> = {}) => ({
  id: 'internship-1',
  studentId: 'student-1',
  departmentId: 'department-1',
  status: InternshipStatus.ONGOING,
  startDate: new Date('2026-06-01T00:00:00.000Z'),
  endDate: new Date('2026-08-31T00:00:00.000Z'),
  ...overrides,
});

const log = (overrides: Record<string, unknown> = {}) => ({
  id: 'log-1',
  internshipId: 'internship-1',
  logDate: new Date('2026-06-02T12:00:00.000Z'),
  content: 'Worked on project',
  attachmentStorageKey: 'internship-1/log-1.pdf',
  ...overrides,
});

const input = {
  internshipId: 'internship-1',
  currentUserId: 'student-1',
  currentUserRole: 'STUDENT',
  currentUserDepartmentId: null,
};

describe('ListDailyLogsUseCase', () => {
  it('allows the student owner and projects attachment presence and URL', async () => {
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship()) };
    const dailyLogRepository = { findByInternship: vi.fn().mockResolvedValue([log(), log({
      id: 'log-2', attachmentStorageKey: null,
    })]) };

    const result = await new ListDailyLogsUseCase(dailyLogRepository, internshipRepository).execute(input);

    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(dailyLogRepository.findByInternship).toHaveBeenCalledWith('internship-1');
    expect(result).toEqual([
      {
        id: 'log-1', internshipId: 'internship-1', logDate: '2026-06-02',
        content: 'Worked on project', attachmentUrl: '/api/v1/daily-logs/log-1/attachment',
        hasAttachment: true,
      },
      {
        id: 'log-2', internshipId: 'internship-1', logDate: '2026-06-02',
        content: 'Worked on project', attachmentUrl: null, hasAttachment: false,
      },
    ]);
  });

  it('denies a student who does not own the internship', async () => {
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship({ studentId: 'another-student' })) };
    const dailyLogRepository = { findByInternship: vi.fn() };

    await expect(new ListDailyLogsUseCase(dailyLogRepository, internshipRepository).execute(input))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Only owner can view logs'));
    expect(dailyLogRepository.findByInternship).not.toHaveBeenCalled();
  });

  it.each([
    InternshipStatus.PENDING_EVALUATION,
    InternshipStatus.EVALUATION,
    InternshipStatus.GRADED,
    InternshipStatus.COMPLETED,
    InternshipStatus.REJECTED,
  ])('allows academic access to the same department in %s', async (status) => {
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship({ status })) };
    const dailyLogRepository = { findByInternship: vi.fn().mockResolvedValue([]) };

    await expect(new ListDailyLogsUseCase(dailyLogRepository, internshipRepository).execute({
      ...input,
      currentUserRole: 'ACADEMIC',
      currentUserDepartmentId: 'department-1',
    })).resolves.toEqual([]);
    expect(dailyLogRepository.findByInternship).toHaveBeenCalledOnce();
  });

  it('denies academic access for another department or before evaluation starts', async () => {
    for (const value of [
      { departmentId: 'department-2', status: InternshipStatus.EVALUATION, departmentForActor: 'department-1' },
      { departmentId: 'department-1', status: InternshipStatus.ONGOING, departmentForActor: 'department-1' },
      { departmentId: 'department-1', status: InternshipStatus.EVALUATION, departmentForActor: null },
    ]) {
      const internshipRepository = { findById: vi.fn().mockResolvedValue(internship(value)) };
      const dailyLogRepository = { findByInternship: vi.fn() };

      await expect(new ListDailyLogsUseCase(dailyLogRepository, internshipRepository).execute({
        ...input,
        currentUserRole: 'ACADEMIC',
        currentUserDepartmentId: value.departmentForActor,
      })).rejects.toBeInstanceOf(DomainException);
      expect(dailyLogRepository.findByInternship).not.toHaveBeenCalled();
    }
  });

  it('denies admin access and preserves the missing-internship error', async () => {
    const dailyLogRepository = { findByInternship: vi.fn() };
    const admin = new ListDailyLogsUseCase(dailyLogRepository, {
      findById: vi.fn().mockResolvedValue(internship()),
    });
    await expect(admin.execute({ ...input, currentUserRole: 'ADMIN' }))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Admins cannot view daily logs'));

    const missing = new ListDailyLogsUseCase(dailyLogRepository, { findById: vi.fn().mockResolvedValue(null) });
    await expect(missing.execute(input))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found'));
    expect(dailyLogRepository.findByInternship).not.toHaveBeenCalled();
  });
});
