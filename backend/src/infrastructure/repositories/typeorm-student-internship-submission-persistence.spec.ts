import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { UserEntity } from '../database/entities/user.entity';
import { TypeOrmStudentInternshipSubmissionPersistence } from './typeorm-student-internship-submission-persistence';

function createAdapter(academics: Array<{ email: string }> = [{ email: 'academic@example.test' }]) {
  const manager = {
    save: vi.fn().mockImplementation(async (_type, value) => value),
    create: vi.fn().mockImplementation((_type, value) => value),
    find: vi.fn().mockResolvedValue(academics),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(manager)),
  };
  return { adapter: new TypeOrmStudentInternshipSubmissionPersistence(dataSource as never), dataSource, manager };
}

describe('TypeOrmStudentInternshipSubmissionPersistence', () => {
  it('saves submission status, history, academic lookup, and notifications in the existing transaction order', async () => {
    const { adapter, dataSource, manager } = createAdapter();
    const internship = {
      id: 'internship-1',
      departmentId: 'department-1',
      studentId: 'student-1',
      status: InternshipStatus.DRAFT,
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-03-30T00:00:00.000Z'),
      isPaidInternship: false,
    };
    const submittedAt = new Date('2026-11-12T10:00:00.000Z');

    await adapter.submit(internship, 'student-1', InternshipStatus.DRAFT, submittedAt);

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship.status).toBe(InternshipStatus.PENDING_COMMISSION);
    expect(manager.save).toHaveBeenNthCalledWith(1, InternshipEntity, internship);
    expect(manager.create).toHaveBeenCalledWith(
      InternshipStatusHistoryEntity,
      expect.objectContaining({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/i),
        internshipId: 'internship-1',
        fromStatus: InternshipStatus.DRAFT,
        toStatus: InternshipStatus.PENDING_COMMISSION,
        changedBy: 'student-1',
        changedAt: submittedAt,
      }),
    );
    expect(manager.find).toHaveBeenCalledWith(UserEntity, {
      where: { role: UserRole.ACADEMIC, departmentId: 'department-1', isActive: true },
    });
    expect(manager.save.mock.calls.map(([type]) => type)).toEqual([
      InternshipEntity,
      InternshipStatusHistoryEntity,
      NotificationOutboxEntity,
    ]);
  });

  it('keeps the transaction successful without notifications when no active academics are found', async () => {
    const { adapter, dataSource, manager } = createAdapter([]);
    const internship = {
      id: 'internship-1',
      departmentId: 'department-1',
      studentId: 'student-1',
      status: InternshipStatus.REVISION_REQUESTED,
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-03-30T00:00:00.000Z'),
      isPaidInternship: false,
    };

    await adapter.submit(internship, 'student-1', InternshipStatus.REVISION_REQUESTED, new Date());

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(manager.save).toHaveBeenCalledTimes(2);
    expect(manager.create).not.toHaveBeenCalledWith(NotificationOutboxEntity, expect.anything());
  });
});
