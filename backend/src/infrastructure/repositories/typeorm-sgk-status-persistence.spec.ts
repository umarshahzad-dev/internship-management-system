import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../domain/entities/internship.entity';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { SgkStatusHistoryEntity } from '../database/entities/sgk-status-history.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { TypeOrmSgkStatusPersistence } from './typeorm-sgk-status-persistence';

const createTracking = () => new SgkTracking(
  'sgk-101',
  'internship-202',
  SgkStatus.PENDING,
  null,
  new Date('2026-09-01T10:00:00Z'),
  new Date('2026-09-01T10:00:00Z'),
);

const createInternship = () => new Internship(
  'internship-202',
  'dept-303',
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
  '203.0.113.7',
  new Date('2026-09-02T10:00:00Z'),
  'academic-2',
  new Date('2026-09-03T10:00:00Z'),
  new Date('2026-09-04T10:00:00Z'),
  new Date('2026-09-05T10:00:00Z'),
  'academic-3',
  true,
  ['laboratory'],
  'other scope',
  { fullName: 'Supervisor Name', branch: 'Engineering', title: 'Lead', email: 'supervisor@example.com' },
  'existing academic note',
);

describe('TypeOrmSgkStatusPersistence', () => {
  it('updates SGK, history, internship and internship history in one transaction', async () => {
    const managerUpdates: Array<{ entity: unknown; where: unknown; data: unknown }> = [];
    const managerSaves: Array<{ entity: unknown; data: unknown }> = [];
    const manager = {
      update: vi.fn(async (entity: unknown, where: unknown, data: unknown) => {
        managerUpdates.push({ entity, where, data });
      }),
      create: vi.fn((_entity: unknown, data: unknown) => data),
      save: vi.fn(async (entity: unknown, data: unknown) => {
        managerSaves.push({ entity, data });
      }),
    };
    const dataSource = {
      transaction: vi.fn(async (work: (manager: typeof manager) => Promise<void>) => work(manager)),
    };
    const persistence = new TypeOrmSgkStatusPersistence(
      {} as never,
      {} as never,
      {} as never,
      undefined,
      dataSource as never,
    );
    const changedAt = new Date('2026-09-15T10:00:00Z');

    await persistence.persistStatusChange({
      tracking: createTracking(),
      internship: createInternship(),
      newStatus: SgkStatus.ACTIVE,
      userId: 'user-404',
      changedAt,
      shouldTransitionInternship: true,
    });

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(managerUpdates).toEqual([
      {
        entity: SgkTrackingEntity,
        where: { id: 'sgk-101' },
        data: { status: SgkStatus.ACTIVE, updatedAt: changedAt },
      },
      {
        entity: InternshipEntity,
        where: { id: 'internship-202', status: InternshipStatus.APPROVED_PENDING_SGK },
        data: { status: InternshipStatus.ONGOING, updatedAt: changedAt },
      },
    ]);
    expect(managerSaves).toHaveLength(2);
    expect(managerSaves[0]).toMatchObject({
      entity: SgkStatusHistoryEntity,
      data: {
        sgkTrackingId: 'sgk-101',
        fromStatus: SgkStatus.PENDING,
        toStatus: SgkStatus.ACTIVE,
        changedBy: 'user-404',
        changedAt,
      },
    });
    expect(managerSaves[1]).toMatchObject({
      entity: InternshipStatusHistoryEntity,
      data: {
        internshipId: 'internship-202',
        fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
        toStatus: InternshipStatus.ONGOING,
        reason: 'SGK kaydı tamamlandı',
        changedBy: 'user-404',
        changedAt,
      },
    });
  });

  it('uses the existing repository fallback when no DataSource is supplied', async () => {
    const sgkTrackingRepository = { update: vi.fn().mockResolvedValue(undefined) };
    const historyRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const internshipRepository = { update: vi.fn().mockResolvedValue(undefined) };
    const internshipHistoryRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const persistence = new TypeOrmSgkStatusPersistence(
      sgkTrackingRepository as never,
      historyRepository as never,
      internshipRepository as never,
      internshipHistoryRepository as never,
    );
    const changedAt = new Date('2026-09-15T10:00:00Z');

    await persistence.persistStatusChange({
      tracking: createTracking(),
      internship: createInternship(),
      newStatus: SgkStatus.ACTIVE,
      userId: 'user-404',
      changedAt,
      shouldTransitionInternship: true,
    });

    expect(sgkTrackingRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      status: SgkStatus.ACTIVE,
      updatedAt: changedAt,
    }));
    expect(historyRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      fromStatus: SgkStatus.PENDING,
      toStatus: SgkStatus.ACTIVE,
      changedBy: 'user-404',
      changedAt,
    }));
    expect(internshipRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      status: InternshipStatus.ONGOING,
      updatedAt: changedAt,
      isRemote: true,
      scope: ['laboratory'],
      scopeOtherNote: 'other scope',
      supervisor: { fullName: 'Supervisor Name', branch: 'Engineering', title: 'Lead', email: 'supervisor@example.com' },
      academicNote: 'existing academic note',
      academicFinalizedAt: new Date('2026-09-05T10:00:00Z'),
      academicFinalizedBy: 'academic-3',
    }));
    expect(internshipHistoryRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
      toStatus: InternshipStatus.ONGOING,
      reason: 'SGK kaydı tamamlandı',
    }));
  });

  it('preserves the repository fallback when internship history is not bound', async () => {
    const sgkTrackingRepository = { update: vi.fn().mockResolvedValue(undefined) };
    const historyRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const internshipRepository = { update: vi.fn().mockResolvedValue(undefined) };
    const persistence = new TypeOrmSgkStatusPersistence(
      sgkTrackingRepository as never,
      historyRepository as never,
      internshipRepository as never,
    );

    await persistence.persistStatusChange({
      tracking: createTracking(),
      internship: createInternship(),
      newStatus: SgkStatus.ACTIVE,
      userId: 'user-404',
      changedAt: new Date('2026-09-15T10:00:00Z'),
      shouldTransitionInternship: true,
    });

    expect(internshipRepository.update).toHaveBeenCalledOnce();
  });

  it('does not update the internship when the status use case disables that side effect', async () => {
    const sgkTrackingRepository = { update: vi.fn().mockResolvedValue(undefined) };
    const historyRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const internshipRepository = { update: vi.fn().mockResolvedValue(undefined) };
    const persistence = new TypeOrmSgkStatusPersistence(
      sgkTrackingRepository as never,
      historyRepository as never,
      internshipRepository as never,
    );

    await persistence.persistStatusChange({
      tracking: createTracking(),
      internship: createInternship(),
      newStatus: SgkStatus.SUBMITTED,
      userId: 'user-404',
      changedAt: new Date('2026-09-15T10:00:00Z'),
      shouldTransitionInternship: false,
    });

    expect(sgkTrackingRepository.update).toHaveBeenCalledOnce();
    expect(historyRepository.create).toHaveBeenCalledOnce();
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });

  it('rejects concurrent duplicate SGK transition inside FOR UPDATE TX and skips duplicate internship history when already ONGOING', async () => {
    const manager = {
      findOne: vi.fn().mockResolvedValue({ id: 'sgk-101', status: SgkStatus.ACTIVE }),
      update: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
    };
    const dataSource = {
      transaction: vi.fn(async (work: (m: typeof manager) => Promise<void>) => work(manager)),
    };
    const persistence = new TypeOrmSgkStatusPersistence(
      {} as never,
      {} as never,
      {} as never,
      undefined,
      dataSource as never,
    );

    await expect(
      persistence.persistStatusChange({
        tracking: createTracking(),
        internship: createInternship(),
        newStatus: SgkStatus.ACTIVE,
        userId: 'user-404',
        changedAt: new Date('2026-09-15T10:00:00Z'),
        shouldTransitionInternship: true,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    const racingManager = {
      findOne: vi.fn().mockResolvedValue({ id: 'sgk-101', status: SgkStatus.PENDING }),
      update: vi
        .fn()
        .mockResolvedValueOnce({ affected: 1 })
        .mockResolvedValueOnce({ affected: 0 }),
      create: vi.fn((_e: unknown, data: unknown) => data),
      save: vi.fn().mockResolvedValue(undefined),
    };
    const racingDataSource = {
      transaction: vi.fn(async (work: (m: typeof racingManager) => Promise<void>) => work(racingManager)),
    };
    const racingPersistence = new TypeOrmSgkStatusPersistence(
      {} as never,
      {} as never,
      {} as never,
      undefined,
      racingDataSource as never,
    );

    await racingPersistence.persistStatusChange({
      tracking: createTracking(),
      internship: createInternship(),
      newStatus: SgkStatus.ACTIVE,
      userId: 'user-404',
      changedAt: new Date('2026-09-15T10:00:00Z'),
      shouldTransitionInternship: true,
    });
    expect(racingManager.save).toHaveBeenCalledTimes(1);
    expect(racingManager.save).toHaveBeenCalledWith(SgkStatusHistoryEntity, expect.anything());
  });
});
