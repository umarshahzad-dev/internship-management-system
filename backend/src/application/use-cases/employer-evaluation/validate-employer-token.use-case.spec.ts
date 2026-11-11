import { createHash } from 'crypto';
import { describe, expect, it, vi } from 'vitest';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { ValidateEmployerTokenUseCase } from './validate-employer-token.use-case';

const plainToken = 'public-evaluation-token';
const tokenHash = createHash('sha256').update(plainToken).digest('hex');

function createUseCase(options: {
  token?: unknown;
  internship?: unknown;
} = {}) {
  const tokenRepository = {
    findByTokenHash: vi.fn().mockResolvedValue(options.token ?? {
      tokenHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      isUsed: false,
      isExpired: vi.fn().mockReturnValue(false),
    }),
  };
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(options.internship ?? {
      id: 'internship-1',
      companyId: 'company-1',
      studentId: 'student-1',
      startDate: new Date('2026-02-01T12:30:00.000Z'),
      endDate: new Date('2026-02-15T18:45:00.000Z'),
    }),
  };
  const companyRepository = {
    findById: vi.fn().mockResolvedValue({ id: 'company-1', name: 'Example Employer' }),
  };
  const userRepository = {
    findById: vi.fn().mockResolvedValue({
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
    }),
  };
  const useCase = new ValidateEmployerTokenUseCase(
    tokenRepository as never,
    internshipRepository as never,
    companyRepository as never,
    userRepository as never,
  );

  return { useCase, tokenRepository, internshipRepository, companyRepository, userRepository };
}

describe('ValidateEmployerTokenUseCase', () => {
  it('hashes the supplied token and returns the existing public verification fields', async () => {
    const { useCase, tokenRepository } = createUseCase();

    await expect(useCase.execute({ plainToken })).resolves.toEqual({
      valid: true,
      internshipId: 'internship-1',
      studentName: 'Ada Lovelace',
      companyName: 'Example Employer',
      startDate: '2026-02-01',
      endDate: '2026-02-15',
    });

    expect(tokenRepository.findByTokenHash).toHaveBeenCalledWith(tokenHash);
  });

  it.each([
    ['used', { isUsed: true, isExpired: vi.fn().mockReturnValue(false) }, 'TOKEN_USED'],
    ['expired', { isUsed: false, isExpired: vi.fn().mockReturnValue(true) }, 'TOKEN_EXPIRED'],
  ])('rejects a %s token before loading its internship', async (_label, state, code) => {
    const { useCase, internshipRepository } = createUseCase({
      token: {
        tokenHash,
        internshipId: 'internship-1',
        type: EmployerTokenType.EVALUATION,
        ...state,
      },
    });

    await expect(useCase.execute({ plainToken })).rejects.toMatchObject({ code });
    expect(internshipRepository.findById).not.toHaveBeenCalled();
  });
});
