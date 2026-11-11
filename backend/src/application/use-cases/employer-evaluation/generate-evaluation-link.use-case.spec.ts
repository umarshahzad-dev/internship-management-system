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
} = {}) {
  const internship = {
    id: 'internship-1',
    departmentId: options.departmentId ?? 'department-1',
    status: options.status ?? InternshipStatus.APPROVED,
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
  const useCase = new GenerateEvaluationLinkUseCase(
    employerTokenRepository as never,
    internshipRepository as never,
    dateProvider as never,
  );

  return { useCase, internshipRepository, employerTokenRepository, dateProvider };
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
    })).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });

    expect(employerTokenRepository.findActiveByInternship).not.toHaveBeenCalled();
    expect(employerTokenRepository.update).not.toHaveBeenCalled();
    expect(employerTokenRepository.create).not.toHaveBeenCalled();
  });

  it('rejects statuses outside the existing evaluation-link gate before token access', async () => {
    const { useCase, employerTokenRepository } = createUseCase({
      status: InternshipStatus.PENDING_EVALUATION,
    });

    await expect(useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
    })).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
      statusCode: 409,
    });

    expect(employerTokenRepository.findActiveByInternship).not.toHaveBeenCalled();
    expect(employerTokenRepository.update).not.toHaveBeenCalled();
    expect(employerTokenRepository.create).not.toHaveBeenCalled();
  });
});
