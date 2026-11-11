import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { RejectInternshipUseCase } from './reject-internship.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createInternship(status: InternshipStatus) {
  return new Internship(
    'internship-1',
    'department-1',
    'student-1',
    'company-1',
    status,
    new Date('2026-02-01T00:00:00.000Z'),
    new Date('2026-02-15T00:00:00.000Z'),
    {},
    false,
    null,
    null,
    now,
    now,
    '192.0.2.10',
    now,
    'academic-previous',
    now,
    now,
    now,
    'academic-finalizer',
    true,
    ['software'],
    'Existing scope details',
    { fullName: 'Supervisor Example', branch: 'Software', title: 'Engineer', email: 'supervisor@example.test' },
    'Existing academic note',
  );
}

function createUseCase(internship: Internship) {
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(internship),
    update: vi.fn(),
  };
  const historyRepository = { create: vi.fn() };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new RejectInternshipUseCase(
    internshipRepository as never,
    historyRepository as never,
    dateProvider as never,
  );

  return { useCase, internshipRepository, historyRepository, dateProvider };
}

describe('RejectInternshipUseCase', () => {
  it.each([
    InternshipStatus.APPLIED,
    InternshipStatus.REVISION,
    InternshipStatus.PENDING_COMMISSION,
  ])('moves %s applications to locked REJECTED and records the reason', async (status) => {
    const internship = createInternship(status);
    const { useCase, internshipRepository, historyRepository } = createUseCase(internship);

    await useCase.execute({
      internshipId: internship.id,
      academicId: 'academic-1',
      reason: 'Application does not satisfy the stated criteria.',
    });

    expect(internshipRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      id: internship.id,
      status: InternshipStatus.REJECTED,
      locked: true,
      approvedAt: null,
      approvedBy: null,
      employerApprovalIp: '192.0.2.10',
      employerApprovalTimestamp: now,
      commissionApprovalUserId: 'academic-previous',
      commissionApprovalTimestamp: now,
      employerLogsApprovedAt: now,
      academicFinalizedAt: null,
      academicFinalizedBy: null,
      isRemote: false,
      scope: null,
      scopeOtherNote: null,
      supervisor: null,
      academicNote: null,
    }));
    expect(historyRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: status,
      toStatus: InternshipStatus.REJECTED,
      reason: 'Application does not satisfy the stated criteria.',
      changedBy: 'academic-1',
      changedAt: now,
    }));
  });

  it('rejects a state outside the existing rejection sources before persistence', async () => {
    const internship = createInternship(InternshipStatus.ONGOING);
    const { useCase, internshipRepository, historyRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute({
      internshipId: internship.id,
      academicId: 'academic-1',
      reason: 'Application does not satisfy the stated criteria.',
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION', statusCode: 409 });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
  });
});
