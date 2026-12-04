import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { EnterAcademicScoreUseCase } from './enter-academic-score.use-case';

const now = new Date('2026-11-12T12:00:00.000Z');

function makeInternship(
  status = InternshipStatus.EVALUATION,
  gradingData: Record<string, unknown> = {},
) {
  return new Internship(
    'internship-1', 'department-1', 'student-1', 'company-1', status,
    new Date('2026-06-01T00:00:00.000Z'), new Date('2026-06-30T00:00:00.000Z'),
    gradingData, false, null, null, new Date('2026-01-01T00:00:00.000Z'),
    new Date('2026-01-01T00:00:00.000Z'),
  );
}

function createUseCase(options: {
  internship?: Internship | null;
  evaluation?: { calculateEmployerScore: () => number } | null;
  failInternshipUpdate?: boolean;
  gradeError?: unknown;
  withScoringPersistence?: boolean;
} = {}) {
  const currentInternship = options.internship === undefined ? makeInternship() : options.internship;
  const evaluation = options.evaluation === undefined
    ? { calculateEmployerScore: vi.fn().mockReturnValue(80) }
    : options.evaluation;
  const internships = {
    findById: vi.fn().mockResolvedValue(currentInternship),
    update: vi.fn().mockImplementation(async (value) => {
      if (options.failInternshipUpdate) throw new Error('internship write failed');
      return value;
    }),
  };
  const history = { create: vi.fn().mockImplementation(async (value) => value) };
  const evaluations = { findByInternship: vi.fn().mockResolvedValue(evaluation) };
  const grades = {
    create: vi.fn().mockImplementation(async (value) => {
      if (options.gradeError) throw options.gradeError;
      return value;
    }),
  };
  const dates = { now: vi.fn().mockReturnValue(now) };
  const scoringPersistence = options.withScoringPersistence
    ? {
        persistScore: vi.fn().mockImplementation(async (input) => ({
          id: input.finalGradeId,
          internshipId: input.internshipId,
          employerScore: input.employerScore,
          academicScore: input.academicScore,
          finalScore: input.finalScore,
          letterGrade: input.letterGrade,
        })),
      }
    : undefined;

  return {
    useCase: new EnterAcademicScoreUseCase(
      internships as never,
      history as never,
      evaluations as never,
      grades as never,
      dates,
      scoringPersistence as never,
    ),
    internships,
    history,
    evaluations,
    grades,
    dates,
    scoringPersistence,
    currentInternship,
  };
}

const validInput = {
  internshipId: 'internship-1',
  academicId: 'academic-1',
  academicDepartmentId: 'department-1',
  logQuality: 80,
  reportQuality: 60,
};

describe('EnterAcademicScoreUseCase', () => {
  it('uses existing default weights, marks the internship graded, and records history', async () => {
    const context = createUseCase();

    const result = await context.useCase.execute(validInput);

    expect(result).toMatchObject({
      internshipId: 'internship-1', employerScore: 80, academicScore: 74,
      finalScore: 76.4, letterGrade: 'BB',
    });
    expect(context.currentInternship?.status).toBe(InternshipStatus.GRADED);
    expect(context.currentInternship?.locked).toBe(true);
    expect(context.grades.create).toHaveBeenCalledOnce();
    expect(context.internships.update).toHaveBeenCalledWith(context.currentInternship);
    expect(context.history.create).toHaveBeenCalledOnce();
    const historyRecord = context.history.create.mock.calls[0][0];
    expect(historyRecord).toMatchObject({
      internshipId: 'internship-1',
      fromStatus: InternshipStatus.EVALUATION,
      toStatus: InternshipStatus.GRADED,
      changedBy: 'academic-1',
      reason: null,
      changedAt: now,
    });
    expect(context.grades.create.mock.invocationCallOrder[0])
      .toBeLessThan(context.internships.update.mock.invocationCallOrder[0]);
    expect(context.internships.update.mock.invocationCallOrder[0])
      .toBeLessThan(context.history.create.mock.invocationCallOrder[0]);
  });

  it('uses configured criteria weights, final weights, and letter-grade ranges', async () => {
    const context = createUseCase({
      internship: makeInternship(InternshipStatus.EVALUATION, {
        academic_criteria: { log_quality: 50, report: 50 },
        weights: { employer: 0.2, academic: 0.8 },
        letter_grade_scale: { CUSTOM: [70, 80] },
      }),
    });

    await expect(context.useCase.execute(validInput)).resolves.toMatchObject({
      employerScore: 80, academicScore: 70, finalScore: 72, letterGrade: 'CUSTOM',
    });
  });

  it('preserves validation, department, and exact EVALUATION state gates before side effects', async () => {
    const invalidScore = createUseCase();
    await expect(invalidScore.useCase.execute({ ...validInput, logQuality: 101 }))
      .rejects.toMatchObject(new DomainException('VALIDATION_ERROR', 'Log quality must be between 0 and 100'));
    await expect(invalidScore.useCase.execute({ ...validInput, reportQuality: Number.NaN }))
      .rejects.toMatchObject(new DomainException('VALIDATION_ERROR', 'Report quality must be between 0 and 100'));
    expect(invalidScore.internships.findById).not.toHaveBeenCalled();

    const wrongDepartment = createUseCase();
    await expect(wrongDepartment.useCase.execute({ ...validInput, academicDepartmentId: 'department-2' }))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Academic cannot score other departments'));
    expect(wrongDepartment.evaluations.findByInternship).not.toHaveBeenCalled();

    const pendingEvaluation = createUseCase({
      internship: makeInternship(InternshipStatus.PENDING_EVALUATION),
    });
    await expect(pendingEvaluation.useCase.execute(validInput))
      .rejects.toMatchObject(new DomainException('INVALID_STATE_TRANSITION', 'Only EVALUATION internships can be graded'));
    expect(pendingEvaluation.evaluations.findByInternship).not.toHaveBeenCalled();
    expect(pendingEvaluation.grades.create).not.toHaveBeenCalled();
  });

  it('requires an employer evaluation before creating a grade', async () => {
    const context = createUseCase({ evaluation: null });

    await expect(context.useCase.execute(validInput))
      .rejects.toMatchObject(new DomainException('EMPLOYER_EVALUATION_MISSING', 'Employer evaluation is required before academic scoring'));
    expect(context.grades.create).not.toHaveBeenCalled();
    expect(context.internships.update).not.toHaveBeenCalled();
    expect(context.history.create).not.toHaveBeenCalled();
  });

  it('preserves sequential partial-write behavior when the internship update fails', async () => {
    const context = createUseCase({ failInternshipUpdate: true });

    await expect(context.useCase.execute(validInput)).rejects.toThrow('internship write failed');

    expect(context.grades.create).toHaveBeenCalledOnce();
    expect(context.internships.update).toHaveBeenCalledOnce();
    expect(context.history.create).not.toHaveBeenCalled();
    expect(context.grades.create.mock.invocationCallOrder[0])
      .toBeLessThan(context.internships.update.mock.invocationCallOrder[0]);
  });

  it('closes boundary gaps such as 89.5 -> BA (D3)', async () => {
    const context = createUseCase({
      evaluation: { calculateEmployerScore: vi.fn().mockReturnValue(89.5) },
    });

    await expect(
      context.useCase.execute({ ...validInput, logQuality: 89.5, reportQuality: 89.5 }),
    ).resolves.toMatchObject({
      finalScore: 89.5,
      letterGrade: 'BA',
    });
  });

  it('maps PostgreSQL 23505 unique violations on grade creation to 409 CONFLICT', async () => {
    const context = createUseCase({ gradeError: { code: '23505' } });

    await expect(context.useCase.execute(validInput)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('delegates transactional persistence to scoringPersistence when provided', async () => {
    const context = createUseCase({ withScoringPersistence: true });

    const result = await context.useCase.execute(validInput);

    expect(context.scoringPersistence?.persistScore).toHaveBeenCalledWith(
      expect.objectContaining({
        internshipId: 'internship-1',
        academicId: 'academic-1',
        employerScore: 80,
        academicScore: 74,
        finalScore: 76.4,
        letterGrade: 'BB',
        now,
      }),
    );
    expect(context.grades.create).not.toHaveBeenCalled();
    expect(context.internships.update).not.toHaveBeenCalled();
    expect(result.letterGrade).toBe('BB');
  });
});
