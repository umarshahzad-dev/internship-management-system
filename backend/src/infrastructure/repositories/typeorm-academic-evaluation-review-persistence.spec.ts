import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { TypeOrmAcademicEvaluationReviewPersistence } from './typeorm-academic-evaluation-review-persistence';

function createAdapter() {
  const queryBuilder = {
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const manager = {
    save: vi.fn().mockImplementation(async (value) => value),
    create: vi.fn().mockImplementation((_type, value) => value),
    createQueryBuilder: vi.fn().mockReturnValue(queryBuilder),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(manager)),
  };
  return { adapter: new TypeOrmAcademicEvaluationReviewPersistence(dataSource as never), dataSource, manager, queryBuilder };
}

const finalizedAt = new Date('2026-11-12T10:00:00.000Z');
const internshipBase = () => ({
  id: 'internship-1',
  departmentId: 'department-1',
  status: InternshipStatus.PENDING_EVALUATION,
  student: { email: 'student@example.test' },
  academicFinalizedAt: null,
  academicFinalizedBy: null,
});

describe('TypeOrmAcademicEvaluationReviewPersistence', () => {
  it('persists final result, history, and notification in order in one transaction', async () => {
    const { adapter, dataSource, manager } = createAdapter();
    const internship = internshipBase();

    await adapter.finalize(
      internship,
      'academic-1',
      InternshipStatus.PENDING_EVALUATION,
      InternshipStatus.COMPLETED,
      'PASS',
      'Good work',
      finalizedAt,
    );

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship).toMatchObject({
      status: InternshipStatus.COMPLETED,
      academicFinalizedAt: finalizedAt,
      academicFinalizedBy: 'academic-1',
    });
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      internship,
      expect.objectContaining({ toStatus: InternshipStatus.COMPLETED, reason: 'Sonuç: PASS - Not: Good work' }),
      expect.objectContaining({ recipientEmail: 'student@example.test', subject: 'Staj Değerlendirme Sonucunuz Açıklandı' }),
    ]);
  });

  it('retains daily-log unlock between internship and history writes for revision', async () => {
    const { adapter, dataSource, manager, queryBuilder } = createAdapter();
    const internship = internshipBase();

    await adapter.requestRevision(
      internship,
      'academic-1',
      InternshipStatus.PENDING_EVALUATION,
      'Please revise the log entries.',
      finalizedAt,
    );

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship.status).toBe(InternshipStatus.REVISION_REQUESTED);
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      internship,
      expect.objectContaining({ toStatus: InternshipStatus.REVISION_REQUESTED }),
      expect.objectContaining({ recipientEmail: 'student@example.test', subject: 'Staj Günlükleri İçin Düzeltme Talebi' }),
    ]);
    expect(queryBuilder.update).toHaveBeenCalledWith(DailyLogEntity);
    expect(queryBuilder.set).toHaveBeenCalledWith({ revisionRequested: true });
    expect(queryBuilder.where).toHaveBeenCalledWith('internship_id = :id', { id: 'internship-1' });
  });
});
