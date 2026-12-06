import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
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
  const uowContext = {
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue(internship),
      update: vi.fn(),
    },
    statusHistory: { create: vi.fn() },
    users: {
      findContactById: vi.fn().mockResolvedValue({
        id: 'student-1',
        email: 'student@example.test',
        firstName: 'Student',
        lastName: 'One',
      }),
    },
    outbox: { enqueue: vi.fn().mockResolvedValue(undefined) },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new RejectInternshipUseCase(unitOfWork, dateProvider as never);

  return { useCase, uowContext, dateProvider };
}

describe('RejectInternshipUseCase', () => {
  it('moves PENDING_COMMISSION applications to locked REJECTED, records academicNote/history, and escapes HTML in outbox notification', async () => {
    const internship = createInternship(InternshipStatus.PENDING_COMMISSION);
    const { useCase, uowContext } = createUseCase(internship);

    await useCase.execute({
      internshipId: internship.id,
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      reason: '<script>alert(1)</script> Application does not satisfy criteria.',
    });

    expect(uowContext.internships.update).toHaveBeenCalledWith(expect.objectContaining({
      id: internship.id,
      status: InternshipStatus.REJECTED,
      locked: true,
      approvedAt: null,
      approvedBy: null,
      academicNote: '<script>alert(1)</script> Application does not satisfy criteria.',
    }));
    expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: InternshipStatus.PENDING_COMMISSION,
      toStatus: InternshipStatus.REJECTED,
      reason: '<script>alert(1)</script> Application does not satisfy criteria.',
      changedBy: 'academic-1',
      changedAt: now,
    }));
    expect(uowContext.outbox.enqueue).toHaveBeenCalledWith(expect.objectContaining({
      recipientEmail: 'student@example.test',
      body: expect.stringContaining('&lt;script&gt;alert(1)&lt;/script&gt;'),
    }));
  });

  it.each([InternshipStatus.ONGOING, InternshipStatus.APPLIED, InternshipStatus.REVISION])(
    'rejects %s outside canonical PENDING_COMMISSION before persistence',
    async (status) => {
      const internship = createInternship(status);
      const { useCase, uowContext, dateProvider } = createUseCase(internship);

      await expect(useCase.execute({
        internshipId: internship.id,
        academicId: 'academic-1',
        academicDepartmentId: 'department-1',
        reason: 'Application does not satisfy the stated criteria.',
      })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

      expect(dateProvider.now).not.toHaveBeenCalled();
      expect(uowContext.internships.update).not.toHaveBeenCalled();
      expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
    },
  );

  it('rejects cross-department academic rejection before mutating state', async () => {
    const internship = createInternship(InternshipStatus.PENDING_COMMISSION);
    const { useCase, uowContext, dateProvider } = createUseCase(internship);

    await expect(useCase.execute({
      internshipId: internship.id,
      academicId: 'academic-2',
      academicDepartmentId: 'department-2',
      reason: 'Cross-department attempt',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
  });
});
