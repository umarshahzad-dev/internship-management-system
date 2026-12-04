import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { TypeOrmAcademicEvaluationReviewPersistence } from './typeorm-academic-evaluation-review-persistence';

function createAdapter(options: {
  lockedStatus?: InternshipStatus;
  activeEval?: Record<string, unknown> | null;
  finalGrade?: Record<string, unknown> | null;
} = {}) {
  const queryBuilder = {
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const manager = {
    findOne: vi.fn().mockImplementation(async (entityType) => {
      if (entityType === InternshipEntity && options.lockedStatus) {
        return { id: 'internship-1', status: options.lockedStatus };
      }
      if (entityType === EmployerEvaluationEntity) {
        return options.activeEval ?? null;
      }
      if (entityType === FinalGradeEntity) {
        return options.finalGrade ?? null;
      }
      return null;
    }),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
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
const internshipBase = (status = InternshipStatus.EVALUATION) => ({
  id: 'internship-1',
  departmentId: 'department-1',
  status,
  student: { email: 'student@example.test' },
  academicFinalizedAt: null,
  academicFinalizedBy: null,
  academicNote: null as string | null,
  locked: false,
  employerLogsApprovedAt: new Date('2026-11-10T10:00:00.000Z') as Date | null,
});

describe('TypeOrmAcademicEvaluationReviewPersistence', () => {
  it('persists final result, locked flag, history, and notification in TX without fabricating final_grades', async () => {
    const { adapter, dataSource, manager } = createAdapter({
      lockedStatus: InternshipStatus.EVALUATION,
      activeEval: { id: 'eval-1' },
    });
    const internship = internshipBase(InternshipStatus.EVALUATION);

    await adapter.finalize(
      internship,
      'academic-1',
      InternshipStatus.EVALUATION,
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
      locked: true,
    });
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      expect.objectContaining({ id: 'internship-1', status: InternshipStatus.COMPLETED, locked: true }),
      expect.objectContaining({ toStatus: InternshipStatus.COMPLETED, reason: 'Sonuç: PASS - Not: Good work' }),
      expect.objectContaining({ recipientEmail: 'student@example.test', subject: 'Staj Değerlendirme Sonucunuz Açıklandı' }),
    ]);
  });

  it('rejects finalization inside TX when active employer evaluation was concurrently superseded', async () => {
    const { adapter } = createAdapter({
      lockedStatus: InternshipStatus.EVALUATION,
      activeEval: null,
    });

    await expect(
      adapter.finalize(
        internshipBase(InternshipStatus.EVALUATION),
        'academic-1',
        InternshipStatus.EVALUATION,
        InternshipStatus.COMPLETED,
        'PASS',
        undefined,
        finalizedAt,
      ),
    ).rejects.toMatchObject({ code: 'EMPLOYER_EVALUATION_MISSING' });
  });

  it('transitions EVALUATION -> ONGOING, revokes unused tokens, supersedes active eval + audits, and flags daily logs (D4)', async () => {
    const activeEval = {
      id: 'eval-1',
      supersededAt: null as Date | null,
      supersededBy: null as string | null,
      supersededReason: null as string | null,
      updatedAt: finalizedAt,
    };
    const { adapter, dataSource, manager, queryBuilder } = createAdapter({
      lockedStatus: InternshipStatus.EVALUATION,
      activeEval,
    });
    const internship = internshipBase(InternshipStatus.EVALUATION);

    await adapter.requestRevision(
      internship,
      'academic-1',
      InternshipStatus.EVALUATION,
      'Please revise <script>log</script> entries.',
      finalizedAt,
    );

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(internship).toMatchObject({
      status: InternshipStatus.ONGOING,
      locked: false,
      employerLogsApprovedAt: null,
      academicNote: 'Please revise <script>log</script> entries.',
    });
    expect(activeEval).toMatchObject({
      supersededAt: finalizedAt,
      supersededBy: 'academic-1',
      supersededReason: 'Please revise <script>log</script> entries.',
    });
    expect(manager.update).toHaveBeenCalledWith(
      EmployerTokenEntity,
      expect.objectContaining({ internshipId: 'internship-1', isUsed: false }),
      expect.objectContaining({ isUsed: true, usedAt: finalizedAt, consumedAt: finalizedAt }),
    );
    expect(manager.save.mock.calls.map(([value]) => value)).toEqual([
      expect.objectContaining({ id: 'internship-1', status: InternshipStatus.ONGOING, locked: false }),
      activeEval,
      expect.objectContaining({ method: 'EVALUATION_REVISION_SUPERSEDED' }),
      expect.objectContaining({ toStatus: InternshipStatus.ONGOING }),
      expect.objectContaining({
        recipientEmail: 'student@example.test',
        body: expect.stringContaining('&lt;script&gt;log&lt;/script&gt;'),
      }),
    ]);
    expect(queryBuilder.update).toHaveBeenCalledWith(DailyLogEntity);
    expect(queryBuilder.set).toHaveBeenCalledWith({
      revisionRequested: true,
      revisionFlagged: true,
    });
    expect(queryBuilder.where).toHaveBeenCalledWith('internship_id = :id', { id: 'internship-1' });
  });
});
