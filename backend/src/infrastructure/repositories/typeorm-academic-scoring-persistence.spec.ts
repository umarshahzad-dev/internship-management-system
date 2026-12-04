import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicScoringPersistence } from './typeorm-academic-scoring-persistence';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

describe('TypeOrmAcademicScoringPersistence', () => {
  const now = new Date('2026-06-01T10:00:00.000Z');
  const baseInput = {
    internshipId: 'internship-1',
    academicId: 'academic-1',
    finalGradeId: 'grade-1',
    employerScore: 80,
    academicScore: 90,
    finalScore: 86,
    letterGrade: 'BA',
    now,
  };

  function createPersistence(options: {
    internship?: Partial<InternshipEntity> | null;
    evaluation?: { id: string } | null;
    existingGrade?: { id: string } | null;
    saveError?: unknown;
  } = {}) {
    const manager = {
      findOne: vi.fn().mockImplementation(async (entity: unknown) => {
        if (entity === InternshipEntity) {
          return options.internship === undefined
            ? { id: 'internship-1', status: InternshipStatus.EVALUATION }
            : options.internship;
        }
        if (entity === FinalGradeEntity) {
          return options.existingGrade ?? null;
        }
        return options.evaluation === undefined ? { id: 'eval-1' } : options.evaluation;
      }),
      create: vi.fn((entity: unknown, payload: Record<string, unknown>) => ({
        ...payload,
        __entity: entity,
      })),
      save: vi.fn().mockImplementation(async (entityTypeOrRecord: unknown, maybeRecord?: any) => {
        const record = maybeRecord ?? entityTypeOrRecord;
        if (options.saveError) {
          throw options.saveError;
        }
        return record;
      }),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<unknown>) => cb(manager)),
    };
    return {
      persistence: new TypeOrmAcademicScoringPersistence(dataSource as any),
      manager,
    };
  }

  it('persists FinalGrade, locks internship as GRADED, and records history inside TX', async () => {
    const { persistence, manager } = createPersistence();

    const result = await persistence.persistScore(baseInput);

    expect(result.id).toBe('grade-1');
    expect(result.letterGrade).toBe('BA');
    expect(manager.update).toHaveBeenCalledWith(
      InternshipEntity,
      { id: 'internship-1' },
      { status: InternshipStatus.GRADED, locked: true, updatedAt: now },
    );
    expect(manager.create).toHaveBeenCalledWith(
      InternshipStatusHistoryEntity,
      expect.objectContaining({
        internshipId: 'internship-1',
        fromStatus: InternshipStatus.EVALUATION,
        toStatus: InternshipStatus.GRADED,
        changedBy: 'academic-1',
        changedAt: now,
      }),
    );
  });

  it('rejects non-EVALUATION internships and missing employer evaluations', async () => {
    const wrongState = createPersistence({
      internship: { id: 'internship-1', status: InternshipStatus.PENDING_EVALUATION },
    });
    await expect(wrongState.persistence.persistScore(baseInput)).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
    });

    const missingEval = createPersistence({ evaluation: null });
    await expect(missingEval.persistence.persistScore(baseInput)).rejects.toMatchObject({
      code: 'EMPLOYER_EVALUATION_MISSING',
    });
  });

  it('maps existing grade or PostgreSQL 23505 unique violations to 409 CONFLICT', async () => {
    const duplicate = createPersistence({ existingGrade: { id: 'grade-existing' } });
    await expect(duplicate.persistence.persistScore(baseInput)).rejects.toMatchObject({
      code: 'CONFLICT',
    });

    const uniqueError = createPersistence({ saveError: { code: '23505' } });
    await expect(uniqueError.persistence.persistScore(baseInput)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });
});
