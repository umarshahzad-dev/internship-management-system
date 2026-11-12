import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { GetInternshipHistoryUseCase } from './get-internship-history.use-case';

const currentInternship = () => new Internship(
  'internship-1', 'department-1', 'student-1', 'company-1', InternshipStatus.GRADED,
  new Date('2026-06-01T00:00:00.000Z'), new Date('2026-06-30T00:00:00.000Z'),
  {}, false, null, null, new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-01T00:00:00.000Z'),
);

const historyRecord = () => new InternshipStatusHistory(
  'history-1', 'internship-1', InternshipStatus.EVALUATION, InternshipStatus.GRADED,
  ' reviewed ', 'academic-1', new Date('2026-07-01T12:30:00.000Z'),
);

function createUseCase(found = currentInternship(), history = [historyRecord()]) {
  const internships = { findById: vi.fn().mockResolvedValue(found) };
  const histories = { findByInternship: vi.fn().mockResolvedValue(history) };
  return {
    useCase: new GetInternshipHistoryUseCase(histories as never, internships as never),
    internships,
    histories,
  };
}

describe('GetInternshipHistoryUseCase', () => {
  it('allows the student owner and maps history while preserving repository order', async () => {
    const first = historyRecord();
    const second = new InternshipStatusHistory(
      'history-2', 'internship-1', InternshipStatus.GRADED, InternshipStatus.COMPLETED,
      null, 'academic-2', new Date('2026-07-02T12:30:00.000Z'),
    );
    const context = createUseCase(currentInternship(), [second, first]);

    await expect(context.useCase.execute({
      internshipId: 'internship-1', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).resolves.toEqual([
      {
        id: 'history-2', internshipId: 'internship-1',
        fromStatus: InternshipStatus.GRADED, toStatus: InternshipStatus.COMPLETED,
        reason: null, changedBy: 'academic-2', changedAt: '2026-07-02T12:30:00.000Z',
      },
      {
        id: 'history-1', internshipId: 'internship-1',
        fromStatus: InternshipStatus.EVALUATION, toStatus: InternshipStatus.GRADED,
        reason: 'reviewed', changedBy: 'academic-1', changedAt: '2026-07-01T12:30:00.000Z',
      },
    ]);
    expect(context.internships.findById).toHaveBeenCalledWith('internship-1');
    expect(context.histories.findByInternship).toHaveBeenCalledWith('internship-1');
  });

  it('allows academic staff scoped to the internship department', async () => {
    const context = createUseCase();

    await expect(context.useCase.execute({
      internshipId: 'internship-1', currentUserId: 'academic-1',
      currentUserRole: 'ACADEMIC', currentUserDepartmentId: 'department-1',
    })).resolves.toHaveLength(1);
  });

  it.each([
    ['STUDENT', 'student-2', null],
    ['ACADEMIC', 'academic-1', 'department-2'],
    ['ACADEMIC', 'academic-1', null],
    ['ADMIN', 'admin-1', null],
    ['UNKNOWN', 'user-1', null],
  ])('denies role=%s when its ownership/scope rule is not satisfied', async (role, userId, departmentId) => {
    const context = createUseCase();

    await expect(context.useCase.execute({
      internshipId: 'internship-1', currentUserId: userId,
      currentUserRole: role, currentUserDepartmentId: departmentId,
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', 'Access denied', 403));
    expect(context.histories.findByInternship).not.toHaveBeenCalled();
  });

  it('returns not found before reading history when the internship is missing', async () => {
    const context = createUseCase(null as never);

    await expect(context.useCase.execute({
      internshipId: 'missing', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found', 404));
    expect(context.histories.findByInternship).not.toHaveBeenCalled();
  });
});
