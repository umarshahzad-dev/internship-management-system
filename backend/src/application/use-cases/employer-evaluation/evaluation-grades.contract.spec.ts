import { describe, expect, it, vi } from 'vitest';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { CreateManualEvaluationUseCase } from './create-manual-evaluation.use-case';
import { SubmitDigitalEvaluationUseCase } from './submit-digital-evaluation.use-case';

const criteria = ['attendance', 'effort', 'timeliness', 'conduct', 'teamwork', 'ethics', 'self_improvement'];
const now = new Date('2020-01-01T00:00:00Z');

function setup(mode: 'manual' | 'digital') {
  const evaluation = {
    findByInternship: vi.fn().mockResolvedValue(null),
    findActiveByInternship: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockImplementation(async (value) => value),
  };
  const internshipRecord = {
    id: 'internship',
    departmentId: 'department',
    status: InternshipStatus.PENDING_EVALUATION,
    recordEmployerEvaluation: vi.fn(),
  };
  const internship = {
    findById: vi.fn().mockResolvedValue(internshipRecord),
    findByIdForUpdate: vi.fn().mockResolvedValue(internshipRecord),
    update: vi.fn(),
  };
  const storage = { save: vi.fn(), delete: vi.fn().mockResolvedValue(undefined) };
  const tokens = {
    findByTokenHash: vi.fn().mockResolvedValue({
      tokenHash: 'fixture-hash', internshipId: 'internship', type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2021-01-01T00:00:00Z'), isUsed: false, createdAt: now, isExpired: () => false,
    }),
    update: vi.fn(),
    consumeUnusedForInternship: vi.fn().mockResolvedValue(undefined),
  };
  const statusHistory = { create: vi.fn().mockResolvedValue(undefined) };
  const unitOfWork = {
    runInTransaction: vi.fn(async (work: (ctx: unknown) => Promise<unknown>) =>
      work({
        internships: internship,
        employerEvaluations: evaluation,
        employerTokens: tokens,
        statusHistory,
        applicationDocuments: { recordScannedSicilFisi: vi.fn() },
        auditLogs: { create: vi.fn() },
      }),
    ),
  };
  const clock = { now: () => now };
  const manual = new CreateManualEvaluationUseCase(unitOfWork as never, storage as never, clock);
  const digital = new SubmitDigitalEvaluationUseCase(tokens as never, evaluation as never, internship as never, clock);
  const execute = (grades: Record<string, string>) => mode === 'manual'
    ? manual.execute({ internshipId: 'internship', academicId: 'academic', academicDepartmentId: 'department', employerName: 'Fixture', grades })
    : digital.execute({ plainToken: 'fixture-token', employerName: 'Fixture', grades });
  return { execute, evaluation, internship, tokens, storage };
}

describe.each(['manual', 'digital'] as const)('%s evaluation grade contract', (mode) => {
  it('scores case-insensitively, preserves letters and criterion order, and ignores extra keys', async () => {
    const { execute, evaluation } = setup(mode);
    const letters = ['a', 'B', 'c', 'D', 'e', 'A', 'b'];
    const input = Object.fromEntries([...criteria].reverse().map((key) => [key, letters[criteria.indexOf(key)]]));
    input.extra = 'invalid';
    await execute(input);
    const saved = evaluation.create.mock.calls[0][0];
    expect(Object.keys(saved.grades)).toEqual(criteria);
    expect(Object.values(saved.grades)).toEqual(letters.map((letter, i) => ({ letter, score: [5, 4, 3, 2, 1, 5, 4][i] })));
    expect(input.extra).toBe('invalid');
  });

  it.each(criteria)('rejects missing %s before any write', async (missing) => {
    const fixture = setup(mode);
    const input = Object.fromEntries(criteria.filter((key) => key !== missing).map((key) => [key, 'A']));
    await expect(fixture.execute(input)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: `Missing grade for ${missing}` });
    expect(fixture.evaluation.create).not.toHaveBeenCalled();
    expect(fixture.internship.update).not.toHaveBeenCalled();
    expect(fixture.tokens.update).not.toHaveBeenCalled();
    expect(fixture.storage.save).not.toHaveBeenCalled();
  });

  it.each(['F', ' A ', ' '])('rejects the untrimmed invalid letter %j', async (letter) => {
    const { execute, evaluation } = setup(mode);
    const input = Object.fromEntries(criteria.map((key) => [key, 'A']));
    input.attendance = letter;
    await expect(execute(input)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: `Invalid grade letter: ${letter}` });
    expect(evaluation.create).not.toHaveBeenCalled();
  });

  it('reports the first criterion error before a later missing grade', async () => {
    const { execute } = setup(mode);
    await expect(execute({ attendance: 'F' })).rejects.toMatchObject({ message: 'Invalid grade letter: F' });
  });
});
