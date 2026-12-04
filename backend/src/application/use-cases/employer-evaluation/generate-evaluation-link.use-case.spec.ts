import { createHash } from 'crypto';
import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { GenerateEvaluationLinkUseCase } from './generate-evaluation-link.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createUseCase(options: {
  departmentId?: string;
  status?: InternshipStatus;
  activeToken?: unknown;
  activeEvaluation?: unknown;
} = {}) {
  const internship = {
    id: 'internship-1',
    departmentId: options.departmentId ?? 'department-1',
    status: options.status ?? InternshipStatus.PENDING_EVALUATION,
  };
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(internship),
  };
  const employerTokenRepository = {
    findActiveByInternship: vi.fn().mockResolvedValue(options.activeToken ?? null),
    create: vi.fn().mockImplementation(async (token) => token),
    update: vi.fn().mockImplementation(async (token) => token),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const employerEvaluationRepository = {
    findByInternship: vi.fn().mockResolvedValue(options.activeEvaluation ?? null),
  };
  const useCase = new GenerateEvaluationLinkUseCase(
    employerTokenRepository as never,
    internshipRepository as never,
    dateProvider as never,
    employerEvaluationRepository as never,
  );

  return { useCase, internshipRepository, employerTokenRepository, employerEvaluationRepository, dateProvider };
}

describe('GenerateEvaluationLinkUseCase', () => {
  it('stores only a hash, expires the link after seven days, and revokes an existing active token first', async () => {
    const existingToken = {
      tokenHash: 'existing-token-hash',
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2026-08-05T10:00:00.000Z'),
      createdAt: new Date('2026-07-29T10:00:00.000Z'),
    };
    const { useCase, employerTokenRepository } = createUseCase({
      activeToken: existingToken,
    });

    const result = await useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
    });

    expect(result.plainToken).toMatch(/^[a-f0-9]{64}$/);
    expect(result.expiresAt).toBe('2026-08-08T10:00:00.000Z');
    expect(employerTokenRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      tokenHash: 'existing-token-hash',
      isUsed: true,
      usedAt: now,
    }));

    const [createdToken] = employerTokenRepository.create.mock.calls[0];
    expect(createdToken.tokenHash).toBe(
      createHash('sha256').update(result.plainToken).digest('hex'),
    );
    expect(createdToken.tokenHash).not.toBe(result.plainToken);
    expect(createdToken).toMatchObject({
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      expiresAt: new Date('2026-08-08T10:00:00.000Z'),
      isUsed: false,
      usedAt: null,
      createdAt: now,
    });
    expect(employerTokenRepository.update.mock.invocationCallOrder[0]).toBeLessThan(
      employerTokenRepository.create.mock.invocationCallOrder[0],
    );
  });

  it('rejects a department mismatch before looking up or writing tokens', async () => {
    const { useCase, employerTokenRepository } = createUseCase({
      departmentId: 'department-2',
    });

    await expect(useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(employerTokenRepository.findActiveByInternship).not.toHaveBeenCalled();
    expect(employerTokenRepository.update).not.toHaveBeenCalled();
    expect(employerTokenRepository.create).not.toHaveBeenCalled();
  });

  it('rejects statuses outside PENDING_EVALUATION and rejects when an active evaluation exists', async () => {
    for (const status of [
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.ONGOING,
      InternshipStatus.EVALUATION,
    ]) {
      const { useCase, employerTokenRepository } = createUseCase({ status });
      await expect(useCase.execute({
        internshipId: 'internship-1',
        academicId: 'academic-1',
        academicDepartmentId: 'department-1',
      })).rejects.toMatchObject({
        code: 'INVALID_STATE_TRANSITION',
      });
      expect(employerTokenRepository.findActiveByInternship).not.toHaveBeenCalled();
      expect(employerTokenRepository.update).not.toHaveBeenCalled();
      expect(employerTokenRepository.create).not.toHaveBeenCalled();
    }

    const withActiveEval = createUseCase({
      status: InternshipStatus.PENDING_EVALUATION,
      activeEvaluation: { id: 'eval-1' },
    });
    await expect(withActiveEval.useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
    })).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
    });
  });
});
