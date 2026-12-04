import { describe, expect, it, vi } from 'vitest';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { TypeOrmDigitalEvaluationPersistence } from './typeorm-digital-evaluation-persistence';

const now = new Date('2026-09-10T10:00:00.000Z');
const grades = {
  attendance: { letter: 'A', score: 5 },
  effort: { letter: 'A', score: 5 },
  timeliness: { letter: 'A', score: 5 },
  conduct: { letter: 'A', score: 5 },
  teamwork: { letter: 'A', score: 5 },
  ethics: { letter: 'A', score: 5 },
  self_improvement: { letter: 'A', score: 5 },
};

describe('TypeOrmDigitalEvaluationPersistence', () => {
  it('atomically creates evaluation, advances PENDING_EVALUATION -> EVALUATION, writes history, and consumes token', async () => {
    const token = {
      tokenHash: 'a'.repeat(64),
      internshipId: 'internship-1',
      tokenType: EmployerTokenType.EVALUATION,
      isUsed: false,
      expiresAt: new Date('2026-09-20T10:00:00.000Z'),
    };
    const internship = {
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
    };
    const manager = {
      findOne: vi.fn().mockImplementation(async (entityType) => {
        if (entityType === EmployerTokenEntity) return token;
        if (entityType === InternshipEntity) return internship;
        return null;
      }),
      create: vi.fn().mockImplementation((entityType, value) => ({ ...value, __entityType: entityType })),
      save: vi.fn().mockImplementation(async (_entityType, value) => value),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    const dataSource = {
      transaction: vi.fn().mockImplementation(async (cb) => cb(manager)),
    };
    const persistence = new TypeOrmDigitalEvaluationPersistence(dataSource as never);

    const result = await persistence.submitDigitalEvaluation({
      tokenHash: token.tokenHash,
      internshipId: 'internship-1',
      evaluationId: 'eval-1',
      employerName: 'Boss',
      grades,
      comments: 'Great work',
      now,
    });

    expect(result).toEqual({
      id: 'eval-1',
      internshipId: 'internship-1',
      method: EvaluationMethod.DIGITAL,
      submittedAt: now,
    });
    expect(manager.update).toHaveBeenCalledWith(
      InternshipEntity,
      { id: 'internship-1' },
      { status: InternshipStatus.EVALUATION, employerLogsApprovedAt: now, updatedAt: now },
    );
    expect(manager.create).toHaveBeenCalledWith(
      InternshipStatusHistoryEntity,
      expect.objectContaining({
        fromStatus: InternshipStatus.PENDING_EVALUATION,
        toStatus: InternshipStatus.EVALUATION,
      }),
    );
    expect(manager.update).toHaveBeenCalledWith(
      EmployerTokenEntity,
      { tokenHash: token.tokenHash },
      { isUsed: true, usedAt: now, consumedAt: now },
    );
  });

  it('maps PostgreSQL unique-violation 23505 to 409 CONFLICT', async () => {
    const token = {
      tokenHash: 'a'.repeat(64),
      internshipId: 'internship-1',
      tokenType: EmployerTokenType.EVALUATION,
      isUsed: false,
      expiresAt: new Date('2026-09-20T10:00:00.000Z'),
    };
    const manager = {
      findOne: vi.fn().mockImplementation(async (entityType) => {
        if (entityType === EmployerTokenEntity) return token;
        if (entityType === InternshipEntity) {
          return { id: 'internship-1', status: InternshipStatus.PENDING_EVALUATION };
        }
        return null;
      }),
      create: vi.fn().mockImplementation((_t, v) => v),
      save: vi.fn().mockImplementation(async (entityType) => {
        if (entityType === EmployerEvaluationEntity) {
          throw { code: '23505' };
        }
      }),
      update: vi.fn(),
    };
    const dataSource = {
      transaction: vi.fn().mockImplementation(async (cb) => cb(manager)),
    };
    const persistence = new TypeOrmDigitalEvaluationPersistence(dataSource as never);

    await expect(
      persistence.submitDigitalEvaluation({
        tokenHash: token.tokenHash,
        internshipId: 'internship-1',
        evaluationId: 'eval-1',
        employerName: 'Boss',
        grades,
        comments: null,
        now,
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
