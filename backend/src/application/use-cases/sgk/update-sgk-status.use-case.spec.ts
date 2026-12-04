import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { UpdateSgkStatusUseCase } from './update-sgk-status.use-case';

describe('UpdateSgkStatusUseCase', () => {
  const trackingId = 'sgk-101';
  const internshipId = 'internship-202';
  const departmentId = 'dept-303';
  const userId = 'user-404';
  const now = new Date('2026-09-15T10:00:00Z');
  let tracking: SgkTracking;
  let internship: Internship;
  let sgkTrackingRepository: { findById: ReturnType<typeof vi.fn> };
  let internshipRepository: { findById: ReturnType<typeof vi.fn> };
  let dateProvider: { now: ReturnType<typeof vi.fn> };
  let statusPersistence: { persistStatusChange: ReturnType<typeof vi.fn> };
  let useCase: UpdateSgkStatusUseCase;

  beforeEach(() => {
    tracking = new SgkTracking(
      trackingId,
      internshipId,
      SgkStatus.PENDING,
      null,
      new Date('2026-09-01T10:00:00Z'),
      new Date('2026-09-01T10:00:00Z'),
    );
    internship = new Internship(
      internshipId,
      departmentId,
      'student-1',
      'company-1',
      InternshipStatus.APPROVED_PENDING_SGK,
      new Date('2026-09-15'),
      new Date('2026-10-15'),
      {},
      false,
      new Date('2026-09-01'),
      'academic-1',
      new Date('2026-09-01'),
      new Date('2026-09-01'),
    );
    sgkTrackingRepository = {
      findById: vi.fn().mockResolvedValue(tracking),
    };
    internshipRepository = {
      findById: vi.fn().mockResolvedValue(internship),
    };
    dateProvider = { now: vi.fn().mockReturnValue(now) };
    statusPersistence = { persistStatusChange: vi.fn().mockResolvedValue(undefined) };
    useCase = new UpdateSgkStatusUseCase(
      sgkTrackingRepository as never,
      internshipRepository as never,
      dateProvider as never,
      statusPersistence,
    );
  });

  it('persists the allowed department-scoped transition and its existing internship side effect', async () => {
    const result = await useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId,
    });

    expect(result).toEqual({
      id: trackingId,
      internshipId,
      status: SgkStatus.ACTIVE,
      documentPath: null,
    });
    expect(statusPersistence.persistStatusChange).toHaveBeenCalledWith({
      tracking,
      internship,
      newStatus: SgkStatus.ACTIVE,
      userId,
      changedAt: now,
      shouldTransitionInternship: true,
    });
  });

  it('keeps APPROVED_PENDING_SGK when SGK is marked ACTIVE before startDate (D7)', async () => {
    const futureInternship = new Internship(
      internshipId,
      departmentId,
      'student-1',
      'company-1',
      InternshipStatus.APPROVED_PENDING_SGK,
      new Date('2026-09-20'),
      new Date('2026-10-20'),
      {},
      false,
      new Date('2026-09-01'),
      'academic-1',
      new Date('2026-09-01'),
      new Date('2026-09-01'),
    );
    internshipRepository.findById.mockResolvedValue(futureInternship);

    await expect(
      useCase.execute({
        sgkTrackingId: trackingId,
        newStatus: SgkStatus.ACTIVE,
        userId,
        departmentId,
      }),
    ).resolves.toMatchObject({ status: SgkStatus.ACTIVE });

    expect(statusPersistence.persistStatusChange).toHaveBeenCalledWith(
      expect.objectContaining({
        newStatus: SgkStatus.ACTIVE,
        shouldTransitionInternship: false,
      }),
    );
  });

  it('does not persist a cross-department request', async () => {
    await expect(useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId: 'another-department',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(statusPersistence.persistStatusChange).not.toHaveBeenCalled();
  });

  it('does not persist an invalid status transition', async () => {
    tracking = new SgkTracking(
      trackingId,
      internshipId,
      SgkStatus.ACTIVE,
      null,
      new Date('2026-09-01T10:00:00Z'),
      new Date('2026-09-01T10:00:00Z'),
    );
    sgkTrackingRepository.findById.mockResolvedValue(tracking);

    await expect(useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.PENDING,
      userId,
      departmentId,
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    expect(statusPersistence.persistStatusChange).not.toHaveBeenCalled();
  });

  it.each([
    [SgkStatus.PENDING, SgkStatus.SUBMITTED, false],
    [SgkStatus.SUBMITTED, SgkStatus.ACTIVE, true],
  ])('preserves the allowed %s to %s transition', async (fromStatus, newStatus, shouldTransitionInternship) => {
    tracking = new SgkTracking(
      trackingId,
      internshipId,
      fromStatus,
      null,
      tracking.createdAt,
      tracking.updatedAt,
    );
    sgkTrackingRepository.findById.mockResolvedValue(tracking);

    await expect(useCase.execute({
      sgkTrackingId: trackingId,
      newStatus,
      userId,
      departmentId,
    })).resolves.toMatchObject({ status: newStatus });

    expect(statusPersistence.persistStatusChange).toHaveBeenCalledWith(expect.objectContaining({
      tracking,
      newStatus,
      shouldTransitionInternship,
    }));
  });

  it.each([
    [SgkStatus.SUBMITTED, SgkStatus.PENDING],
    [SgkStatus.ACTIVE, SgkStatus.SUBMITTED],
  ])('preserves rejection of the %s to %s transition', async (fromStatus, newStatus) => {
    tracking = new SgkTracking(
      trackingId,
      internshipId,
      fromStatus,
      null,
      tracking.createdAt,
      tracking.updatedAt,
    );
    sgkTrackingRepository.findById.mockResolvedValue(tracking);

    await expect(useCase.execute({
      sgkTrackingId: trackingId,
      newStatus,
      userId,
      departmentId,
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
    expect(statusPersistence.persistStatusChange).not.toHaveBeenCalled();
  });

  it('preserves missing tracking and internship errors without requesting persistence', async () => {
    sgkTrackingRepository.findById.mockResolvedValue(null);
    await expect(useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId,
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(statusPersistence.persistStatusChange).not.toHaveBeenCalled();

    sgkTrackingRepository.findById.mockResolvedValue(tracking);
    internshipRepository.findById.mockResolvedValue(null);
    await expect(useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId,
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(statusPersistence.persistStatusChange).not.toHaveBeenCalled();
  });

  it('does not request internship transition for SGK activation in another internship state', async () => {
    internship = new Internship(
      internship.id,
      internship.departmentId,
      internship.studentId,
      internship.companyId,
      InternshipStatus.ONGOING,
      internship.startDate,
      internship.endDate,
      internship.gradingData,
      internship.locked,
      internship.approvedAt,
      internship.approvedBy,
      internship.createdAt,
      internship.updatedAt,
    );
    internshipRepository.findById.mockResolvedValue(internship);
    tracking = new SgkTracking(
      tracking.id,
      tracking.internshipId,
      SgkStatus.SUBMITTED,
      null,
      tracking.createdAt,
      tracking.updatedAt,
    );
    sgkTrackingRepository.findById.mockResolvedValue(tracking);

    await useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId,
    });

    expect(statusPersistence.persistStatusChange).toHaveBeenCalledWith(expect.objectContaining({
      shouldTransitionInternship: false,
    }));
  });
});
