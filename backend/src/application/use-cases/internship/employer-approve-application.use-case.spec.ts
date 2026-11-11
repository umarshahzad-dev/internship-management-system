import { createHash } from 'crypto';
import { describe, expect, it, vi } from 'vitest';
import { Company } from '../../../domain/entities/company.entity';
import { EmployerToken } from '../../../domain/entities/employer-token.entity';
import { Internship } from '../../../domain/entities/internship.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { EmployerApproveApplicationUseCase } from './employer-approve-application.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');
const plainToken = 'employer-approval-unit-test-token';
const tokenHash = createHash('sha256').update(plainToken).digest('hex');

function createInternship(status: InternshipStatus) {
  return new Internship(
    'internship-1',
    'department-1',
    'student-1',
    'company-1',
    status,
    new Date('2026-02-01T00:00:00.000Z'),
    new Date('2026-02-15T00:00:00.000Z'),
    {},
    false,
    null,
    null,
    now,
    now,
  );
}

function createToken(options: {
  type?: EmployerTokenType;
  isUsed?: boolean;
  expiresAt?: Date;
} = {}) {
  return new EmployerToken(
    tokenHash,
    'internship-1',
    options.type ?? EmployerTokenType.APPLICATION_APPROVAL,
    options.expiresAt ?? new Date(now.getTime() + 60_000),
    options.isUsed ?? false,
    null,
    now,
  );
}

function createCompany() {
  return new Company(
    'company-1',
    'Example Company',
    '1234567890',
    null,
    null,
    'Konya',
    'Engineering',
    'Example address',
    null,
    'Example Contact',
    'employer@example.test',
    null,
    true,
    true,
    now,
    now,
  );
}

function createUseCase(options: {
  token?: EmployerToken | null;
  internship?: Internship | null;
  company?: Company | null;
} = {}) {
  const tokenRepository = {
    findByTokenHash: vi.fn().mockResolvedValue(options.token ?? createToken()),
    update: vi.fn(),
  };
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(options.internship ?? createInternship(InternshipStatus.PENDING_EMPLOYER)),
    update: vi.fn(),
  };
  const companyRepository = {
    findById: vi.fn().mockResolvedValue(options.company ?? createCompany()),
    update: vi.fn(),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new EmployerApproveApplicationUseCase(
    tokenRepository as never,
    internshipRepository as never,
    companyRepository as never,
    dateProvider as never,
  );

  return { useCase, tokenRepository, internshipRepository, companyRepository, dateProvider };
}

describe('EmployerApproveApplicationUseCase', () => {
  it.each([
    ['used', createToken({ isUsed: true })],
    ['expired', createToken({ expiresAt: new Date(now.getTime() - 1) })],
    ['wrong-purpose', createToken({ type: EmployerTokenType.EVALUATION })],
  ])('rejects a %s token before loading or changing application data', async (_description, token) => {
    const { useCase, tokenRepository, internshipRepository, companyRepository } = createUseCase({ token });

    await expect(useCase.execute({ token: plainToken, ipAddress: '203.0.113.10' }))
      .rejects.toMatchObject({ code: 'UNAUTHORIZED', statusCode: 401 });

    expect(tokenRepository.findByTokenHash).toHaveBeenCalledWith(tokenHash);
    expect(internshipRepository.findById).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(companyRepository.update).not.toHaveBeenCalled();
    expect(tokenRepository.update).not.toHaveBeenCalled();
  });

  it('advances employer approval and preserves the current ordered writes', async () => {
    const internship = createInternship(InternshipStatus.PENDING_EMPLOYER);
    const token = createToken();
    const company = createCompany();
    const { useCase, tokenRepository, internshipRepository, companyRepository } = createUseCase({
      token,
      internship,
      company,
    });

    await useCase.execute({
      token: plainToken,
      ipAddress: '203.0.113.10',
      sgkNumber: 'SGK-123',
      iban: 'TR000000000000000000000000',
    });

    expect(internship.status).toBe(InternshipStatus.PENDING_COMMISSION);
    expect(internship.employerApprovalIp).toBe('203.0.113.10');
    expect(internship.employerApprovalTimestamp).toBe(now);
    expect(internshipRepository.update).toHaveBeenCalledWith(internship);
    expect(companyRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      id: 'company-1',
      sgkNumber: 'SGK-123',
      iban: 'TR000000000000000000000000',
      updatedAt: now,
    }));
    expect(token.isUsed).toBe(true);
    expect(token.usedAt).toBe(now);
    expect(tokenRepository.update).toHaveBeenCalledWith(token);

    expect(internshipRepository.update.mock.invocationCallOrder[0])
      .toBeLessThan(companyRepository.update.mock.invocationCallOrder[0]);
    expect(companyRepository.update.mock.invocationCallOrder[0])
      .toBeLessThan(tokenRepository.update.mock.invocationCallOrder[0]);
  });
})
