import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UpdateSgkStatusUseCase } from './update-sgk-status.use-case';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { Internship } from '../../../domain/entities/internship.entity';
import { SgkTrackingEntity } from '../../../infrastructure/database/entities/sgk-tracking.entity';
import { SgkStatusHistoryEntity } from '../../../infrastructure/database/entities/sgk-status-history.entity';
import { InternshipEntity } from '../../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../../infrastructure/database/entities/internship-status-history.entity';

describe('UpdateSgkStatusUseCase', () => {
  let useCase: UpdateSgkStatusUseCase;
  let mockSgkRepo: any;
  let mockHistoryRepo: any;
  let mockInternshipRepo: any;
  let mockDateProvider: any;
  let mockInternshipHistoryRepo: any;
  let mockDataSource: any;

  const trackingId = 'sgk-101';
  const internshipId = 'internship-202';
  const departmentId = 'dept-303';
  const userId = 'user-404';
  const now = new Date('2026-09-15T10:00:00Z');

  beforeEach(() => {
    const dummyTracking = new SgkTracking(
      trackingId,
      internshipId,
      SgkStatus.PENDING,
      null,
      new Date('2026-09-01T10:00:00Z'),
      new Date('2026-09-01T10:00:00Z'),
    );

    const dummyInternship = new Internship(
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

    mockSgkRepo = {
      findById: vi.fn().mockResolvedValue(dummyTracking),
      update: vi.fn().mockResolvedValue(dummyTracking),
    };

    mockHistoryRepo = {
      create: vi.fn().mockResolvedValue(undefined),
    };

    mockInternshipRepo = {
      findById: vi.fn().mockResolvedValue(dummyInternship),
      update: vi.fn().mockResolvedValue(dummyInternship),
    };

    mockDateProvider = {
      now: vi.fn().mockReturnValue(now),
    };

    mockInternshipHistoryRepo = {
      create: vi.fn().mockResolvedValue(undefined),
    };
  });

  it('atomically transitions internship to ONGOING when SGK becomes ACTIVE (DataSource transaction)', async () => {
    const managerUpdates: any[] = [];
    const managerSaves: any[] = [];

    mockDataSource = {
      transaction: vi.fn(async (cb: any) => {
        const mockManager = {
          update: vi.fn(async (entity, where, updateData) => {
            managerUpdates.push({ entity, where, updateData });
          }),
          create: vi.fn((entity, data) => data),
          save: vi.fn(async (entity, data) => {
            managerSaves.push({ entity, data });
          }),
        };
        return cb(mockManager);
      }),
    };

    useCase = new UpdateSgkStatusUseCase(
      mockSgkRepo,
      mockHistoryRepo,
      mockInternshipRepo,
      mockDateProvider,
      mockInternshipHistoryRepo,
      mockDataSource,
    );

    const result = await useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId,
    });

    expect(result.status).toBe(SgkStatus.ACTIVE);
    expect(mockDataSource.transaction).toHaveBeenCalled();

    // Verify SGK update in transaction
    const sgkUpdate = managerUpdates.find((u) => u.entity === SgkTrackingEntity);
    expect(sgkUpdate).toBeDefined();
    expect(sgkUpdate.updateData.status).toBe(SgkStatus.ACTIVE);

    // Verify SGK history saved in transaction
    const sgkHistory = managerSaves.find((s) => s.entity === SgkStatusHistoryEntity);
    expect(sgkHistory).toBeDefined();
    expect(sgkHistory.data.toStatus).toBe(SgkStatus.ACTIVE);

    // Verify Internship updated to ONGOING in transaction
    const internshipUpdate = managerUpdates.find((u) => u.entity === InternshipEntity);
    expect(internshipUpdate).toBeDefined();
    expect(internshipUpdate.updateData.status).toBe(InternshipStatus.ONGOING);

    // Verify InternshipStatusHistory saved in transaction
    const internshipHistory = managerSaves.find((s) => s.entity === InternshipStatusHistoryEntity);
    expect(internshipHistory).toBeDefined();
    expect(internshipHistory.data.fromStatus).toBe(InternshipStatus.APPROVED_PENDING_SGK);
    expect(internshipHistory.data.toStatus).toBe(InternshipStatus.ONGOING);
  });

  it('updates internship and logs history via repository fallback when DataSource is absent', async () => {
    useCase = new UpdateSgkStatusUseCase(
      mockSgkRepo,
      mockHistoryRepo,
      mockInternshipRepo,
      mockDateProvider,
      mockInternshipHistoryRepo,
    );

    const result = await useCase.execute({
      sgkTrackingId: trackingId,
      newStatus: SgkStatus.ACTIVE,
      userId,
      departmentId,
    });

    expect(result.status).toBe(SgkStatus.ACTIVE);
    expect(mockSgkRepo.update).toHaveBeenCalled();
    expect(mockHistoryRepo.create).toHaveBeenCalled();
    expect(mockInternshipRepo.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: InternshipStatus.ONGOING }),
    );
    expect(mockInternshipHistoryRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
        toStatus: InternshipStatus.ONGOING,
      }),
    );
  });
});
