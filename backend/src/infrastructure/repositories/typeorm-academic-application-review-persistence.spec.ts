import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { TypeOrmAcademicApplicationReviewPersistence } from './typeorm-academic-application-review-persistence';

function createAdapter() {
  const manager = {
    save: vi.fn().mockImplementation(async (value) => value),
    create: vi.fn().mockImplementation((_type, value) => value),
    findOne: vi.fn().mockResolvedValue(null),
    find: vi.fn().mockResolvedValue([]),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(manager)),
  };
  return { adapter: new TypeOrmAcademicApplicationReviewPersistence(dataSource as never), dataSource, manager };
}

const changedAt = new Date('2026-11-12T10:00:00.000Z');
const internshipBase = () => ({
  id: 'internship-1',
  departmentId: 'department-1',
  status: InternshipStatus.PENDING_COMMISSION,
  student: { email: 'student@example.test', firstName: 'Aylin', lastName: 'Student' },
});

describe('TypeOrmAcademicApplicationReviewPersistence', () => {
  it('preserves approval write and lookup order in one transaction', async () => {
    const { adapter, dataSource, manager } = createAdapter();
    const internship = internshipBase();
    manager.find.mockResolvedValue([{ id: 'admin-1', email: 'admin@example.test' }]);

    await adapter.approve(internship, 'department-1', 'academic-1', InternshipStatus.PENDING_COMMISSION, changedAt);

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship).toMatchObject({
      status: InternshipStatus.APPROVED_PENDING_SGK,
      commissionApprovalTimestamp: changedAt,
      commissionApprovalUserId: 'academic-1',
    });
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      internship,
      expect.objectContaining({ toStatus: InternshipStatus.APPROVED_PENDING_SGK }),
      expect.objectContaining({ status: 'PENDING' }),
      expect.objectContaining({ recipientEmail: 'admin@example.test' }),
    ]);
    expect(manager.findOne).toHaveBeenCalledWith(SgkTrackingEntity, { where: { internshipId: 'internship-1' } });
  });

  it('saves rejection, history, and student notification in order', async () => {
    const { adapter, dataSource, manager } = createAdapter();
    const internship = internshipBase();

    await adapter.reject(internship, 'academic-1', InternshipStatus.PENDING_COMMISSION, 'Reason long enough', changedAt);

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship.status).toBe(InternshipStatus.REJECTED);
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      internship,
      expect.objectContaining({ toStatus: InternshipStatus.REJECTED, reason: 'Reason long enough' }),
      expect.objectContaining({ recipientEmail: 'student@example.test', subject: 'Staj Başvurunuz Reddedildi' }),
    ]);
  });

  it('saves revision request, unlocked internship, history, and notification in order', async () => {
    const { adapter, dataSource, manager } = createAdapter();
    const internship = { ...internshipBase(), locked: true };

    await adapter.requestRevision(
      internship,
      'academic-1',
      InternshipStatus.PENDING_COMMISSION,
      'Reason long enough',
      changedAt,
    );

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship).toMatchObject({ status: InternshipStatus.REVISION_REQUESTED, locked: false });
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      internship,
      expect.objectContaining({ toStatus: InternshipStatus.REVISION_REQUESTED, reason: 'Reason long enough' }),
      expect.objectContaining({ recipientEmail: 'student@example.test', subject: 'Staj Başvurunuz İçin Düzeltme İstendi' }),
    ]);
  });
});
