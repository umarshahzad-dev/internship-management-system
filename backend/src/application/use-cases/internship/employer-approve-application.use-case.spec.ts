import { createHash } from 'crypto';
import { describe, expect, it, vi } from 'vitest';
import { Company } from '../../../domain/entities/company.entity';
import { EmployerToken } from '../../../domain/entities/employer-token.entity';
import { Internship } from '../../../domain/entities/internship.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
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
  const uowContext = {
    employerTokens: {
      findByTokenHashForUpdate: vi.fn().mockResolvedValue(options.token ?? createToken()),
      consumeByTokenHash: vi.fn().mockResolvedValue(undefined),
    },
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue(
        options.internship ?? createInternship(InternshipStatus.PENDING_EMPLOYER),
      ),
      update: vi.fn(),
    },
    statusHistory: {
      create: vi.fn(),
    },
    companies: {
      findByIdForUpdate: vi.fn().mockResolvedValue(options.company ?? createCompany()),
      update: vi.fn(),
    },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new EmployerApproveApplicationUseCase(unitOfWork, dateProvider as never);

  return { useCase, uowContext, dateProvider };
}

describe('EmployerApproveApplicationUseCase', () => {
  it.each([
    ['used', createToken({ isUsed: true })],
    ['expired', createToken({ expiresAt: new Date(now.getTime() - 1) })],
    ['wrong-purpose', createToken({ type: EmployerTokenType.EVALUATION })],
  ])('rejects a %s token before loading or changing application data', async (_description, token) => {
    const { useCase, uowContext } = createUseCase({ token });

    await expect(useCase.execute({ token: plainToken, ipAddress: '203.0.113.10' }))
      .rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    expect(uowContext.employerTokens.findByTokenHashForUpdate).toHaveBeenCalledWith(tokenHash);
    expect(uowContext.internships.findByIdForUpdate).not.toHaveBeenCalled();
    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.companies.update).not.toHaveBeenCalled();
    expect(uowContext.employerTokens.consumeByTokenHash).not.toHaveBeenCalled();
  });

  it('advances employer approval, records status history, updates missing company fiscal data, and consumes token in order', async () => {
    const internship = createInternship(InternshipStatus.PENDING_EMPLOYER);
    const token = createToken();
    const company = createCompany();
    const { useCase, uowContext } = createUseCase({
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
    expect(uowContext.internships.update).toHaveBeenCalledWith(internship);
    expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: 'internship-1',
      fromStatus: InternshipStatus.PENDING_EMPLOYER,
      toStatus: InternshipStatus.PENDING_COMMISSION,
      changedAt: now,
    }));
    expect(uowContext.companies.update).toHaveBeenCalledWith(expect.objectContaining({
      id: 'company-1',
      sgkNumber: 'SGK-123',
      iban: 'TR000000000000000000000000',
      updatedAt: now,
    }));
    expect(uowContext.employerTokens.consumeByTokenHash).toHaveBeenCalledWith(tokenHash, now);

    expect(uowContext.internships.update.mock.invocationCallOrder[0])
      .toBeLessThan(uowContext.companies.update.mock.invocationCallOrder[0]);
    expect(uowContext.companies.update.mock.invocationCallOrder[0])
      .toBeLessThan(uowContext.employerTokens.consumeByTokenHash.mock.invocationCallOrder[0]);
  });
});
