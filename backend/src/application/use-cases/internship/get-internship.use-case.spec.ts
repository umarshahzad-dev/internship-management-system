import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { GetInternshipUseCase } from './get-internship.use-case';

function makeInternship() {
  return new Internship(
    'internship-1', 'department-1', 'student-1', 'company-1', InternshipStatus.APPROVED_PENDING_SGK,
    new Date('2026-06-01T00:00:00.000Z'), new Date('2026-06-30T00:00:00.000Z'),
    {}, false, new Date('2026-05-01T10:00:00.000Z'), 'academic-1',
    new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-02T00:00:00.000Z'),
    '203.0.113.10', new Date('2026-05-01T09:00:00.000Z'), 'academic-1',
    new Date('2026-05-01T10:00:00.000Z'), new Date('2026-06-30T10:00:00.000Z'),
  );
}

function createUseCase(found: Internship | null = makeInternship()) {
  const repository = { findById: vi.fn().mockResolvedValue(found) };
  return { useCase: new GetInternshipUseCase(repository as never), repository };
}

describe('GetInternshipUseCase', () => {
  it.each([
    ['STUDENT', 'student-1', null],
    ['ACADEMIC', 'academic-1', 'department-1'],
  ])('allows authorized %s and preserves the existing detail projection', async (role, userId, departmentId) => {
    const context = createUseCase();

    await expect(context.useCase.execute({
      internshipId: 'internship-1', currentUserId: userId,
      currentUserRole: role, currentUserDepartmentId: departmentId,
    })).resolves.toEqual({
      id: 'internship-1', departmentId: 'department-1', studentId: 'student-1',
      companyId: 'company-1', status: InternshipStatus.APPROVED_PENDING_SGK,
      startDate: '2026-06-01', endDate: '2026-06-30', locked: false,
      approvedAt: '2026-05-01T10:00:00.000Z', approvedBy: 'academic-1',
      employerApprovalIp: '203.0.113.10',
      employerApprovalTimestamp: '2026-05-01T09:00:00.000Z',
      commissionApprovalUserId: 'academic-1',
      commissionApprovalTimestamp: '2026-05-01T10:00:00.000Z',
      employerLogsApprovedAt: '2026-06-30T10:00:00.000Z',
    });
    expect(context.repository.findById).toHaveBeenCalledWith('internship-1');
  });

  it.each([
    ['STUDENT', 'student-2', null],
    ['ACADEMIC', 'academic-1', 'department-2'],
    ['ACADEMIC', 'academic-1', null],
    ['ADMIN', 'admin-1', null],
  ])('denies role=%s outside its existing owner/department rules', async (role, userId, departmentId) => {
    const context = createUseCase();

    await expect(context.useCase.execute({
      internshipId: 'internship-1', currentUserId: userId,
      currentUserRole: role, currentUserDepartmentId: departmentId,
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', 'Insufficient permissions', 403));
  });

  it('reports a missing internship before applying role checks', async () => {
    const context = createUseCase(null);

    await expect(context.useCase.execute({
      internshipId: 'missing', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found', 404));
  });
});
