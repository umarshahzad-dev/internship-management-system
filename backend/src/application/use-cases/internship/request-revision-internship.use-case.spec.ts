import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { RequestRevisionInternshipUseCase } from './request-revision-internship.use-case';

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
  const useCase = new RequestRevisionInternshipUseCase(unitOfWork, dateProvider as never);

  return { useCase, uowContext, dateProvider };
}

describe('RequestRevisionInternshipUseCase', () => {
  it('moves PENDING_COMMISSION applications to REVISION_REQUESTED, records academicNote/history, and enqueues escaped notification', async () => {
    const internship = createInternship(InternshipStatus.PENDING_COMMISSION);
    const { useCase, uowContext } = createUseCase(internship);

    await useCase.execute({
      internshipId: internship.id,
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      reason: 'Please clarify <b>the daily activities</b>.',
    });

    expect(uowContext.internships.update).toHaveBeenCalledWith(expect.objectContaining({
      id: internship.id,
      status: InternshipStatus.REVISION_REQUESTED,
      locked: false,
      approvedAt: null,
      approvedBy: null,
      academicNote: 'Please clarify <b>the daily activities</b>.',
    }));
    expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: InternshipStatus.PENDING_COMMISSION,
      toStatus: InternshipStatus.REVISION_REQUESTED,
      reason: 'Please clarify <b>the daily activities</b>.',
      changedBy: 'academic-1',
      changedAt: now,
    }));
    expect(uowContext.outbox.enqueue).toHaveBeenCalledWith(expect.objectContaining({
      recipientEmail: 'student@example.test',
      body: expect.stringContaining('&lt;b&gt;the daily activities&lt;/b&gt;'),
    }));
  });

  it.each([InternshipStatus.ONGOING, InternshipStatus.APPLIED])(
    'rejects %s outside canonical PENDING_COMMISSION before persistence',
    async (status) => {
      const internship = createInternship(status);
      const { useCase, uowContext, dateProvider } = createUseCase(internship);

      await expect(useCase.execute({
        internshipId: internship.id,
        academicId: 'academic-1',
        academicDepartmentId: 'department-1',
        reason: 'Please clarify the daily activities.',
      })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

      expect(dateProvider.now).not.toHaveBeenCalled();
      expect(uowContext.internships.update).not.toHaveBeenCalled();
      expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
    },
  );

  it('rejects cross-department academic revision request before mutating state', async () => {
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
