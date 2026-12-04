import { describe, expect, it, vi } from 'vitest';
import { TypeOrmInternshipFinalizationPersistence } from './typeorm-internship-finalization-persistence';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';

describe('TypeOrmInternshipFinalizationPersistence', () => {
  const now = new Date('2026-06-10T12:00:00.000Z');
  const input = { internshipId: 'internship-1', userId: 'academic-1', now };

  function createPersistence(options: {
    status?: InternshipStatus;
    finalScore?: number | null;
    hasActiveEvaluation?: boolean;
  } = {}) {
    let internshipLookupCount = 0;
    const manager = {
      findOne: vi.fn().mockImplementation(async (entity: unknown) => {
        if (entity === InternshipEntity) {
          internshipLookupCount += 1;
          if (internshipLookupCount === 1) {
            return { id: 'internship-1', status: options.status ?? InternshipStatus.GRADED };
          }
          return {
            id: 'internship-1',
            student: { email: 'student@example.com' },
          };
        }
        if (entity === EmployerEvaluationEntity) {
          return options.hasActiveEvaluation === false ? null : { id: 'eval-1' };
        }
        if (entity === FinalGradeEntity) {
          return options.finalScore === null || options.finalScore === undefined
            ? null
            : { id: 'grade-1', finalScore: options.finalScore };
        }
        return null;
      }),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      create: vi.fn((entity: unknown, payload: Record<string, unknown>) => ({
        ...payload,
        __entity: entity,
      })),
      save: vi.fn(async (_entity: unknown, record: unknown) => record),
    };
    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<void>) => cb(manager)),
    };
    return {
      persistence: new TypeOrmInternshipFinalizationPersistence(dataSource as any),
      manager,
    };
  }

  it('transitions GRADED -> COMPLETED when finalScore >= 50 and enqueues outbox', async () => {
    const { persistence, manager } = createPersistence({ finalScore: 72 });

    await persistence.finalize(input);

    expect(manager.update).toHaveBeenCalledWith(
      InternshipEntity,
      { id: 'internship-1' },
      {
        status: InternshipStatus.COMPLETED,
        locked: true,
        academicFinalizedAt: now,
        academicFinalizedBy: 'academic-1',
        updatedAt: now,
      },
    );
    expect(manager.create).toHaveBeenCalledWith(
      InternshipStatusHistoryEntity,
      expect.objectContaining({
        fromStatus: InternshipStatus.GRADED,
        toStatus: InternshipStatus.COMPLETED,
      }),
    );
    expect(manager.create).toHaveBeenCalledWith(
      NotificationOutboxEntity,
      expect.objectContaining({
        recipientEmail: 'student@example.com',
      }),
    );
  });

  it('transitions GRADED -> REJECTED when finalScore < 50', async () => {
    const { persistence, manager } = createPersistence({ finalScore: 44.5 });

    await persistence.finalize(input);

    expect(manager.update).toHaveBeenCalledWith(
      InternshipEntity,
      { id: 'internship-1' },
      expect.objectContaining({
        status: InternshipStatus.REJECTED,
        locked: true,
      }),
    );
    expect(manager.create).toHaveBeenCalledWith(
      InternshipStatusHistoryEntity,
      expect.objectContaining({
        fromStatus: InternshipStatus.GRADED,
        toStatus: InternshipStatus.REJECTED,
      }),
    );
  });

  it('rejects non-GRADED state inside pessimistic transaction', async () => {
    const { persistence } = createPersistence({ status: InternshipStatus.EVALUATION });

    await expect(persistence.finalize(input)).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
    });
  });

  it('rejects finalization when active employer evaluation is missing inside TX', async () => {
    const { persistence } = createPersistence({ hasActiveEvaluation: false });

    await expect(persistence.finalize(input)).rejects.toMatchObject({
      code: 'EMPLOYER_EVALUATION_MISSING',
    });
  });
});
