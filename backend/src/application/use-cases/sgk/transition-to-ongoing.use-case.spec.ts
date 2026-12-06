import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Internship } from '../../../domain/entities/internship.entity';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { TransitionToOngoingUseCase } from './transition-to-ongoing.use-case';

const now = new Date('2026-07-01T10:00:00.000Z');

const createInternship = (status = InternshipStatus.APPROVED_PENDING_SGK, startDate = new Date('2026-06-01T00:00:00.000Z')) => new Internship(
  'internship-1',
  'department-1',
  'student-1',
  'company-1',
  status,
  startDate,
  new Date('2026-08-01T00:00:00.000Z'),
  { academic: 90 },
  true,
  new Date('2026-05-01T00:00:00.000Z'),
  'academic-1',
  new Date('2026-04-01T00:00:00.000Z'),
  new Date('2026-06-20T00:00:00.000Z'),
  '192.0.2.10',
  new Date('2026-05-02T00:00:00.000Z'),
  'commission-1',
  new Date('2026-05-03T00:00:00.000Z'),
  new Date('2026-06-15T00:00:00.000Z'),
  new Date('2026-06-25T00:00:00.000Z'),
  'academic-finalizer-1',
  true,
  ['software'],
  'scope note',
  { fullName: 'Supervisor', branch: 'Engineering', title: 'Lead', email: 'supervisor@example.test' },
  'Academic note',
);

const activeSgk = () => new SgkTracking(
  'sgk-1', 'internship-1', SgkStatus.ACTIVE, 'sgk/document.pdf', now, now,
);

const setup = (options: {
  internship?: Internship | null;
  sgk?: SgkTracking | null;
  historyError?: Error;
} = {}) => {
  const uowContext = {
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue('internship' in options ? options.internship : createInternship()),
      update: vi.fn(async (value: Internship) => value),
    },
    statusHistory: {
      create: vi.fn().mockImplementation(async (value) => {
        if (options.historyError) throw options.historyError;
        return value;
      }),
    },
    sgkTracking: {
      findByInternship: vi.fn().mockResolvedValue('sgk' in options ? options.sgk : activeSgk()),
    },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const dateProvider = { now: vi.fn(() => now) };
  const useCase = new TransitionToOngoingUseCase(unitOfWork, dateProvider);
  return { useCase, uowContext, dateProvider };
};

describe('TransitionToOngoingUseCase', () => {
  it('preserves the guarded transition, persisted fields, and history write order', async () => {
    const { useCase, uowContext, dateProvider } = setup();

    await expect(useCase.execute({
      internshipId: 'internship-1',
      userId: 'admin-1',
      departmentId: 'department-1',
    })).resolves.toBeUndefined();

    expect(uowContext.sgkTracking.findByInternship).toHaveBeenCalledWith('internship-1');
    const updated = uowContext.internships.update.mock.calls[0][0];
    expect(updated).toBeInstanceOf(Internship);
    expect(updated.id).toBe('internship-1');
    expect(updated.departmentId).toBe('department-1');
    expect(updated.status).toBe(InternshipStatus.ONGOING);
    expect(updated.startDate).toEqual(new Date('2026-06-01T00:00:00.000Z'));
    expect(updated.endDate).toEqual(new Date('2026-08-01T00:00:00.000Z'));
    expect(updated.gradingData).toEqual({ academic: 90 });
    expect(updated.locked).toBe(true);
    expect(updated.employerApprovalIp).toBe('192.0.2.10');
    expect(updated.commissionApprovalUserId).toBe('commission-1');
    expect(updated.employerLogsApprovedAt).toEqual(new Date('2026-06-15T00:00:00.000Z'));
    expect(updated.updatedAt).toEqual(now);
    expect(updated.academicFinalizedAt).toEqual(new Date('2026-06-25T00:00:00.000Z'));
    expect(updated.academicFinalizedBy).toBe('academic-finalizer-1');
    expect(updated.isRemote).toBe(true);
    expect(updated.scope).toEqual(['software']);
    expect(updated.scopeOtherNote).toBe('scope note');
    expect(updated.supervisor).toEqual({
      fullName: 'Supervisor',
      branch: 'Engineering',
      title: 'Lead',
      email: 'supervisor@example.test',
    });
    expect(updated.academicNote).toBe('Academic note');
    expect(dateProvider.now).toHaveBeenCalledOnce();
    const history = uowContext.statusHistory.create.mock.calls[0][0];
    expect(history).toMatchObject({
      internshipId: 'internship-1',
      fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
      toStatus: InternshipStatus.ONGOING,
      reason: null,
      changedBy: 'admin-1',
      changedAt: now,
    });
    expect(history.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(uowContext.internships.update.mock.invocationCallOrder[0])
      .toBeLessThan(uowContext.statusHistory.create.mock.invocationCallOrder[0]);
  });

  it('preserves same-state idempotency for already-ongoing internships', async () => {
    const { useCase, uowContext, dateProvider } = setup({
      internship: createInternship(InternshipStatus.ONGOING),
    });

    await expect(useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).resolves.toBeUndefined();
    expect(uowContext.sgkTracking.findByInternship).not.toHaveBeenCalled();
    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });

  it('preserves missing and cross-department denials before SGK access', async () => {
    const missing = setup({ internship: null });
    await expect(missing.useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found'));
    expect(missing.uowContext.sgkTracking.findByInternship).not.toHaveBeenCalled();

    const otherDepartment = setup({ internship: createInternship(InternshipStatus.APPROVED_PENDING_SGK) });
    await expect(otherDepartment.useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-2',
    })).rejects.toMatchObject(new DomainException(
      'FORBIDDEN', 'User cannot manage internships of other departments',
    ));
    expect(otherDepartment.uowContext.sgkTracking.findByInternship).not.toHaveBeenCalled();
  });

  it('preserves source-state, SGK-active, and start-date requirements', async () => {
    const wrongState = setup({ internship: createInternship(InternshipStatus.REJECTED) });
    await expect(wrongState.useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
    expect(wrongState.uowContext.sgkTracking.findByInternship).not.toHaveBeenCalled();

    const inactiveSgk = setup({ sgk: new SgkTracking('sgk-1', 'internship-1', SgkStatus.PENDING, null, now, now) });
    await expect(inactiveSgk.useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'SGK_NOT_ACTIVE' });
    expect(inactiveSgk.uowContext.internships.update).not.toHaveBeenCalled();

    const beforeStart = setup({ internship: createInternship(
      InternshipStatus.APPROVED_PENDING_SGK,
      new Date('2026-07-02T00:00:00.000Z'),
    ) });
    await expect(beforeStart.useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
    expect(beforeStart.uowContext.internships.update).not.toHaveBeenCalled();
  });

  it('propagates history persistence errors out of the transaction so the unit of work rolls back', async () => {
    const historyError = new Error('history store unavailable');
    const { useCase, uowContext } = setup({ historyError });

    await expect(useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toBe(historyError);
    expect(uowContext.internships.update).toHaveBeenCalledOnce();
    expect(uowContext.statusHistory.create).toHaveBeenCalledOnce();
  });
});
