import { createHash } from 'crypto';
import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { ResendEmployerEvaluationLinkUseCase } from './resend-employer-evaluation-link.use-case';

const now = new Date('2026-10-01T12:00:00.000Z');

function createInternship(overrides: {
  status?: InternshipStatus;
  departmentId?: string;
  studentId?: string;
  supervisorEmail?: string | null;
} = {}) {
  return new Internship(
    'internship-1',
    overrides.departmentId ?? 'dept-1',
    overrides.studentId ?? 'student-1',
    'company-1',
    overrides.status ?? InternshipStatus.PENDING_EVALUATION,
    new Date('2026-07-01T00:00:00.000Z'),
    new Date('2026-08-01T00:00:00.000Z'),
    {},
    false,
    null,
    null,
    now,
    now,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    false,
    null,
    null,
    overrides.supervisorEmail
      ? { fullName: 'Lead', branch: 'CS', title: 'Mgr', email: overrides.supervisorEmail }
      : null,
    null,
  );
}

function setup(options: {
  internship?: Internship | null;
  activeEval?: unknown;
  recentCount?: number;
  supervisorEmail?: string | null;
  companyContactEmail?: string | null;
} = {}) {
  const uowContext = {
    internships: {
      findByIdForUpdate: vi
        .fn()
        .mockResolvedValue('internship' in options ? options.internship : createInternship()),
      findContactEmails: vi.fn().mockResolvedValue({
        supervisorEmail: options.supervisorEmail ?? null,
        companyContactEmail: options.companyContactEmail ?? 'hr@company.test',
      }),
    },
    employerEvaluations: {
      findActiveByInternship: vi.fn().mockResolvedValue(options.activeEval ?? null),
    },
    employerTokens: {
      countCreatedOnOrAfter: vi.fn().mockResolvedValue(options.recentCount ?? 0),
      consumeUnusedForInternship: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(undefined),
    },
    companies: {
      findContactEmail: vi.fn().mockResolvedValue(options.companyContactEmail ?? 'hr@company.test'),
    },
    outbox: {
      enqueue: vi.fn().mockResolvedValue(undefined),
    },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const tokenGenerator = { generateRandomToken: vi.fn().mockReturnValue('plain-token-abc') };
  const configProvider = { get: vi.fn().mockResolvedValue('https://imas.ktun.edu.tr') };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };

  const useCase = new ResendEmployerEvaluationLinkUseCase(
    unitOfWork,
    tokenGenerator as never,
    configProvider as never,
    dateProvider as never,
    logger as never,
  );

  return { useCase, uowContext, tokenGenerator, logger };
}

describe('ResendEmployerEvaluationLinkUseCase', () => {
  it('enforces actor scope, state, active evaluation, and hourly rate limit', async () => {
    const wrongDept = setup();
    await expect(
      wrongDept.useCase.execute({
        internshipId: 'internship-1',
        actor: { role: 'ACADEMIC', departmentId: 'dept-other' },
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const wrongStudent = setup();
    await expect(
      wrongStudent.useCase.execute({
        internshipId: 'internship-1',
        actor: { role: 'STUDENT', studentId: 'student-other' },
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const wrongState = setup({ internship: createInternship({ status: InternshipStatus.EVALUATION }) });
    await expect(
      wrongState.useCase.execute({
        internshipId: 'internship-1',
        actor: { role: 'STUDENT', studentId: 'student-1' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const activeEval = setup({ activeEval: { id: 'eval-1' } });
    await expect(
      activeEval.useCase.execute({
        internshipId: 'internship-1',
        actor: { role: 'ACADEMIC', departmentId: 'dept-1' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const rateLimited = setup({ recentCount: 3 });
    await expect(
      rateLimited.useCase.execute({
        internshipId: 'internship-1',
        actor: { role: 'ACADEMIC', departmentId: 'dept-1' },
      }),
    ).rejects.toMatchObject({ code: 'TOO_MANY_REQUESTS' });
  });

  it('invalidates prior tokens, creates hashed EVALUATION token, falls back to company email with warning, and enqueues outbox email', async () => {
    const { useCase, uowContext, logger } = setup({
      supervisorEmail: null,
      companyContactEmail: 'hr@company.test',
    });

    const result = await useCase.execute({
      internshipId: 'internship-1',
      actor: { role: 'ACADEMIC', departmentId: 'dept-1' },
    });

    const expectedHash = createHash('sha256').update('plain-token-abc').digest('hex');
    expect(result.expiresAt).toBe(new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString());
    expect(uowContext.employerTokens.consumeUnusedForInternship).toHaveBeenCalledWith('internship-1', now);
    expect(uowContext.employerTokens.create).toHaveBeenCalledWith(expect.objectContaining({
      tokenHash: expectedHash,
      internshipId: 'internship-1',
      type: EmployerTokenType.EVALUATION,
      isUsed: false,
    }));
    expect(logger.warn).toHaveBeenCalledOnce();
    expect(uowContext.outbox.enqueue).toHaveBeenCalledWith(expect.objectContaining({
      recipientEmail: 'hr@company.test',
      body: expect.stringContaining('https://imas.ktun.edu.tr/employer/evaluate/plain-token-abc'),
    }));
  });
});
