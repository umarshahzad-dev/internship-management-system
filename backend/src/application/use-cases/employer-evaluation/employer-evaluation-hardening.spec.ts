import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { ValidateEmployerTokenUseCase } from './validate-employer-token.use-case';
import { SubmitDigitalEvaluationUseCase } from './submit-digital-evaluation.use-case';

describe('employer evaluation hardening', () => {
  const now = new Date('2026-09-08T10:00:00.000Z');
  const token = 'evaluation-token';
  const tokenHash = createHash('sha256').update(token).digest('hex');
  let tokenRepository: any;
  let internshipRepository: any;
  let evaluationRepository: any;
  let dateProvider: any;

  beforeEach(() => {
    tokenRepository = {
      findByTokenHash: vi.fn(),
      findActiveByInternship: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    internshipRepository = {
      findById: vi.fn(),
      findAllByStudent: vi.fn(),
      findAllByDepartment: vi.fn(),
      findActiveByStudent: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    evaluationRepository = {
      findByInternship: vi.fn(),
      create: vi.fn(),
    };
    dateProvider = { now: vi.fn().mockReturnValue(now) };
  });

  it('rejects an application-approval token when validating an employer evaluation', async () => {
    tokenRepository.findByTokenHash.mockResolvedValue({
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.APPLICATION_APPROVAL,
      isUsed: false,
      isExpired: vi.fn().mockReturnValue(false),
    });

    const useCase = new ValidateEmployerTokenUseCase(
      tokenRepository,
      internshipRepository,
      { findById: vi.fn() } as any,
      { findById: vi.fn() } as any,
    );

    await expect(useCase.execute({ plainToken: token })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    } satisfies Partial<DomainException>);
  });

  it('records the employer log approval timestamp when a digital evaluation is submitted', async () => {
    tokenRepository.findByTokenHash.mockResolvedValue({
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2026-09-09T10:00:00.000Z'),
      isUsed: false,
      createdAt: now,
      isExpired: vi.fn().mockReturnValue(false),
    });
    const internship = {
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
      recordEmployerEvaluation: vi.fn(),
    };
    internshipRepository.findById.mockResolvedValue(internship);
    evaluationRepository.findByInternship.mockResolvedValue(null);
    evaluationRepository.create.mockImplementation(async (evaluation: any) => evaluation);

    const useCase = new SubmitDigitalEvaluationUseCase(
      tokenRepository,
      evaluationRepository,
      internshipRepository,
      dateProvider,
    );

    await useCase.execute({
      plainToken: token,
      employerName: 'KTUN Employer',
      grades: {
        attendance: 'A',
        effort: 'A',
        timeliness: 'A',
        conduct: 'A',
        teamwork: 'A',
        ethics: 'A',
        self_improvement: 'A',
      },
    });

    expect(internship.recordEmployerEvaluation).toHaveBeenCalledWith(now, true);
    expect(internshipRepository.update).toHaveBeenCalledWith(internship);
  });

  it('creates the evaluation before advancing status and consuming the token', async () => {
    const tokenEntity = {
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2026-09-09T10:00:00.000Z'),
      isUsed: false,
      createdAt: now,
      isExpired: vi.fn().mockReturnValue(false),
    };
    tokenRepository.findByTokenHash.mockResolvedValue(tokenEntity);
    const internship = {
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
      recordEmployerEvaluation: vi.fn(),
    };
    internshipRepository.findById.mockResolvedValue(internship);
    evaluationRepository.findByInternship.mockResolvedValue(null);
    evaluationRepository.create.mockImplementation(async (evaluation: any) => evaluation);

    const useCase = new SubmitDigitalEvaluationUseCase(
      tokenRepository,
      evaluationRepository,
      internshipRepository,
      dateProvider,
    );

    const result = await useCase.execute({
      plainToken: token,
      employerName: 'KTUN Employer',
      grades: {
        attendance: 'A',
        effort: 'B',
        timeliness: 'C',
        conduct: 'D',
        teamwork: 'E',
        ethics: 'A',
        self_improvement: 'B',
      },
      comments: 'Digital evaluation',
    });

    expect(tokenRepository.findByTokenHash).toHaveBeenCalledWith(tokenHash);
    expect(evaluationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: 'internship-1',
      method: 'DIGITAL',
      employerName: 'KTUN Employer',
      enteredBy: null,
      comments: 'Digital evaluation',
      scannedSicilFisiPath: null,
      grades: {
        attendance: { letter: 'A', score: 5 },
        effort: { letter: 'B', score: 4 },
        timeliness: { letter: 'C', score: 3 },
        conduct: { letter: 'D', score: 2 },
        teamwork: { letter: 'E', score: 1 },
        ethics: { letter: 'A', score: 5 },
        self_improvement: { letter: 'B', score: 4 },
      },
    }));
    expect(internship.recordEmployerEvaluation).toHaveBeenCalledWith(now, true);
    expect(internshipRepository.update).toHaveBeenCalledWith(internship);
    expect(tokenRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      isUsed: true,
      usedAt: now,
    }));
    expect(evaluationRepository.create.mock.invocationCallOrder[0]).toBeLessThan(
      internshipRepository.update.mock.invocationCallOrder[0],
    );
    expect(internshipRepository.update.mock.invocationCallOrder[0]).toBeLessThan(
      tokenRepository.update.mock.invocationCallOrder[0],
    );
    expect(result).toMatchObject({
      internshipId: 'internship-1',
      method: 'DIGITAL',
      submittedAt: now.toISOString(),
      employerLogsApprovedAt: now.toISOString(),
    });
  });

  it('rejects an invalid grade before creating an evaluation or approving logs', async () => {
    tokenRepository.findByTokenHash.mockResolvedValue({
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2026-09-09T10:00:00.000Z'),
      isUsed: false,
      createdAt: now,
      isExpired: vi.fn().mockReturnValue(false),
    });
    const internship = {
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
      recordEmployerEvaluation: vi.fn(),
    };
    internshipRepository.findById.mockResolvedValue(internship);
    evaluationRepository.findByInternship.mockResolvedValue(null);

    const useCase = new SubmitDigitalEvaluationUseCase(
      tokenRepository,
      evaluationRepository,
      internshipRepository,
      dateProvider,
    );

    await expect(useCase.execute({
      plainToken: token,
      employerName: 'KTUN Employer',
      grades: {
        attendance: 'Z',
        effort: 'A',
        timeliness: 'A',
        conduct: 'A',
        teamwork: 'A',
        ethics: 'A',
        self_improvement: 'A',
      },
    })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    expect(evaluationRepository.create).not.toHaveBeenCalled();
    expect(internship.recordEmployerEvaluation).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(tokenRepository.update).not.toHaveBeenCalled();
  });

  it('blocks digital evaluation when internship is not PENDING_EVALUATION and maps 23505 to 409', async () => {
    tokenRepository.findByTokenHash.mockResolvedValue({
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2026-09-09T10:00:00.000Z'),
      isUsed: false,
      createdAt: now,
      isExpired: vi.fn().mockReturnValue(false),
    });
    internshipRepository.findById.mockResolvedValue({
      id: 'internship-1',
      status: InternshipStatus.ONGOING,
    });

    const useCase = new SubmitDigitalEvaluationUseCase(
      tokenRepository,
      evaluationRepository,
      internshipRepository,
      dateProvider,
    );

    await expect(useCase.execute({
      plainToken: token,
      employerName: 'KTUN Employer',
      grades: {
        attendance: 'A',
        effort: 'A',
        timeliness: 'A',
        conduct: 'A',
        teamwork: 'A',
        ethics: 'A',
        self_improvement: 'A',
      },
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    internshipRepository.findById.mockResolvedValue({
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
      recordEmployerEvaluation: vi.fn(),
    });
    evaluationRepository.findByInternship.mockResolvedValue(null);
    evaluationRepository.create.mockRejectedValue({ code: '23505' });

    await expect(useCase.execute({
      plainToken: token,
      employerName: 'KTUN Employer',
      grades: {
        attendance: 'A',
        effort: 'A',
        timeliness: 'A',
        conduct: 'A',
        teamwork: 'A',
        ethics: 'A',
        self_improvement: 'A',
      },
    })).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
