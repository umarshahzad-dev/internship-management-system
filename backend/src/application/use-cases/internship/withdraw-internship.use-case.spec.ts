import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { WithdrawInternshipUseCase } from './withdraw-internship.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createInternship(status: InternshipStatus, studentId = 'student-1') {
  return new Internship(
    'internship-1',
    'department-1',
    studentId,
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
    null,
    null,
    null,
    null,
    null,
    true,
    ['software'],
    'Existing scope details',
    { fullName: 'Supervisor Example', branch: 'Software', title: 'Engineer', email: 'supervisor@example.test' },
    'Existing academic note',
  );
}

function createUseCase(internship: Internship) {
  const uowContext = {
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue(internship),
      update: vi.fn(),
    },
    employerTokens: {
      consumeUnusedForInternship: vi.fn().mockResolvedValue(undefined),
    },
    statusHistory: { create: vi.fn() },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new WithdrawInternshipUseCase(unitOfWork, dateProvider as never);

  return { useCase, uowContext, dateProvider };
}

describe('WithdrawInternshipUseCase', () => {
  it('withdraws a draft owned by the caller, locks it, and records history', async () => {
    const internship = createInternship(InternshipStatus.DRAFT);
    const { useCase, uowContext } = createUseCase(internship);

    await useCase.execute(internship.id, 'student-1');

    expect(uowContext.internships.update).toHaveBeenCalledWith(expect.objectContaining({
      id: internship.id,
      status: InternshipStatus.WITHDRAWN,
      locked: true,
      employerApprovalIp: '192.0.2.10',
      employerApprovalTimestamp: now,
      isRemote: true,
      scope: ['software'],
      scopeOtherNote: 'Existing scope details',
      supervisor: { fullName: 'Supervisor Example', branch: 'Software', title: 'Engineer', email: 'supervisor@example.test' },
      academicNote: 'Existing academic note',
    }));
    expect(uowContext.employerTokens.consumeUnusedForInternship).toHaveBeenCalledWith(
      internship.id,
      now,
    );
    expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: InternshipStatus.DRAFT,
      toStatus: InternshipStatus.WITHDRAWN,
      changedBy: 'student-1',
      changedAt: now,
    }));
  });

  it('rejects a different student before date lookup or writes', async () => {
    const internship = createInternship(InternshipStatus.DRAFT);
    const { useCase, uowContext, dateProvider } = createUseCase(internship);

    await expect(useCase.execute(internship.id, 'student-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
  });

  it('blocks withdrawal for post-approval and terminal states', async () => {
    for (const status of [
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.ONGOING,
      InternshipStatus.PENDING_EVALUATION,
      InternshipStatus.EVALUATION,
      InternshipStatus.GRADED,
      InternshipStatus.COMPLETED,
      InternshipStatus.REJECTED,
      InternshipStatus.WITHDRAWN,
    ]) {
      const internship = createInternship(status);
      const { useCase, uowContext, dateProvider } = createUseCase(internship);

      await expect(useCase.execute(internship.id, 'student-1'))
        .rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

      expect(dateProvider.now).not.toHaveBeenCalled();
      expect(uowContext.internships.update).not.toHaveBeenCalled();
      expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
    }
  });

  it('allows withdrawal from PENDING_EMPLOYER, PENDING_COMMISSION, and REVISION_REQUESTED and consumes unused tokens', async () => {
    for (const status of [
      InternshipStatus.PENDING_EMPLOYER,
      InternshipStatus.PENDING_COMMISSION,
      InternshipStatus.REVISION_REQUESTED,
    ]) {
      const internship = createInternship(status);
      const { useCase, uowContext } = createUseCase(internship);

      await useCase.execute(internship.id, 'student-1');

      expect(internship.status).toBe(InternshipStatus.WITHDRAWN);
      expect(internship.locked).toBe(true);
      expect(internship.approvedAt).toBeNull();
      expect(internship.approvedBy).toBeNull();
      expect(uowContext.internships.update).toHaveBeenCalledOnce();
      expect(uowContext.employerTokens.consumeUnusedForInternship).toHaveBeenCalledWith(
        internship.id,
        now,
      );
      expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
        fromStatus: status,
        toStatus: InternshipStatus.WITHDRAWN,
      }));
    }
  });
});
