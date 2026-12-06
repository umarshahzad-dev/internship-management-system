import { describe, expect, it, vi } from 'vitest';
import { EmployerEvaluation } from '../../domain/entities/employer-evaluation.entity';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { UserEntity } from '../database/entities/user.entity';
import { TypeOrmUnitOfWork } from './typeorm-unit-of-work';

const now = new Date('2026-11-12T10:00:00.000Z');

describe('TypeOrmUnitOfWork', () => {
  it('runs work inside a DataSource transaction with pessimistic_write locks, idempotent SGK insert, token consumption, and outbox enqueue', async () => {
    const insertExecute = vi.fn().mockResolvedValue({});
    const internshipRow = {
      id: 'internship-1',
      departmentId: 'department-1',
      studentId: 'student-1',
      companyId: 'company-1',
      status: InternshipStatus.DRAFT,
      startDate: new Date('2026-03-02T00:00:00.000Z'),
      endDate: new Date('2026-03-31T00:00:00.000Z'),
      gradingData: {},
      locked: false,
      approvedAt: null,
      approvedBy: null,
      employerApprovalIp: null,
      employerApprovalTimestamp: null,
      commissionApprovalUserId: null,
      commissionApprovalTimestamp: null,
      employerLogsApprovedAt: null,
      academicFinalizedAt: null,
      academicFinalizedBy: null,
      isRemote: false,
      isPaidInternship: true,
      scope: [],
      scopeOtherNote: null,
      supervisor: null,
      supervisorEmail: null,
      academicNote: null,
      createdAt: now,
      updatedAt: now,
    } as InternshipEntity;

    const manager = {
      findOne: vi.fn(async (entity) => {
        if (entity === InternshipEntity) return internshipRow;
        return null;
      }),
      find: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      create: vi.fn((_entity, data) => data),
      save: vi.fn(async (_entity, data) => data),
      createQueryBuilder: vi.fn(() => ({
        insert: () => ({
          into: (target: unknown) => {
            expect(target).toBe(SgkTrackingEntity);
            return {
              values: () => ({
                orIgnore: () => ({ execute: insertExecute }),
              }),
            };
          },
        }),
      })),
    };
    const dataSource = {
      transaction: vi.fn(async (cb) => cb(manager)),
    };
    const uow = new TypeOrmUnitOfWork(dataSource as never);

    const lockedInternship = await uow.runInTransaction(async (ctx) => {
      await ctx.users.lockById('student-1');
      const found = await ctx.internships.findByIdForUpdate('internship-1');
      await ctx.sgkTracking.createIfNotExists(
        new SgkTracking('sgk-1', 'internship-1', SgkStatus.PENDING, null, now, now),
      );
      await ctx.employerTokens.consumeUnusedForInternship(
        'internship-1',
        now,
        EmployerTokenType.EVALUATION,
      );
      await ctx.outbox.enqueue({
        recipientEmail: 'academic@example.test',
        subject: 'Subject',
        body: 'Body',
      });
      return found;
    });

    expect(lockedInternship?.id).toBe('internship-1');
    expect(manager.findOne).toHaveBeenCalledWith(UserEntity, {
      where: { id: 'student-1' },
      lock: { mode: 'pessimistic_write' },
    });
    expect(manager.findOne).toHaveBeenCalledWith(InternshipEntity, {
      where: { id: 'internship-1' },
      lock: { mode: 'pessimistic_write' },
    });
    expect(insertExecute).toHaveBeenCalledOnce();
    expect(manager.update).toHaveBeenCalledWith(
      EmployerTokenEntity,
      { internshipId: 'internship-1', isUsed: false, tokenType: EmployerTokenType.EVALUATION },
      { isUsed: true, usedAt: now, consumedAt: now },
    );
    expect(manager.save).toHaveBeenCalledWith(
      NotificationOutboxEntity,
      expect.objectContaining({
        recipientEmail: 'academic@example.test',
        status: OutboxStatus.PENDING,
        retryCount: 0,
      }),
    );
  });

  it('maps PostgreSQL unique violation 23505 on employer evaluation insert to DomainException CONFLICT', async () => {
    const manager = {
      create: vi.fn((_entity, data) => data),
      save: vi.fn().mockRejectedValue({ code: '23505' }),
    };
    const uow = new TypeOrmUnitOfWork({
      transaction: vi.fn(async (cb) => cb(manager)),
    } as never);

    await expect(
      uow.runInTransaction((ctx) =>
        ctx.employerEvaluations.create(
          new EmployerEvaluation(
            'eval-1',
            'internship-1',
            EvaluationMethod.MANUAL,
            'Boss',
            'academic-1',
            {
              attendance: { letter: 'A', score: 5 },
              effort: { letter: 'A', score: 5 },
              timeliness: { letter: 'A', score: 5 },
              conduct: { letter: 'A', score: 5 },
              teamwork: { letter: 'A', score: 5 },
              ethics: { letter: 'A', score: 5 },
              self_improvement: { letter: 'A', score: 5 },
            },
            null,
            null,
            now,
            now,
          ),
        ),
      ),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Evaluation already exists for this internship',
    });
    expect(manager.create).toHaveBeenCalledWith(
      EmployerEvaluationEntity,
      expect.objectContaining({ id: 'eval-1', supersededAt: null }),
    );
  });
});
