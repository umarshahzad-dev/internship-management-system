import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CompleteInternshipUseCase } from './complete-internship.use-case';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { Internship } from '../../../domain/entities/internship.entity';

describe('CompleteInternshipUseCase Unit Test (B1)', () => {
  let useCase: CompleteInternshipUseCase;
  let mockInternshipRepo: any;
  let mockHistoryRepo: any;
  let mockTokenRepo: any;
  let mockCompanyRepo: any;
  let mockTokenGenerator: any;
  let mockEmailSender: any;
  let mockConfig: any;
  let mockDateProvider: any;
  let mockLogger: any;
  let mockCompletionPersistence: any;

  const studentId = 'student-uuid-1';
  const internshipId = 'internship-uuid-1';
  const companyId = 'company-uuid-1';

  beforeEach(() => {
    const dummyInternship = new Internship(
      internshipId,
      'dept-uuid-1',
      studentId,
      companyId,
      InternshipStatus.ONGOING,
      new Date('2026-07-01T00:00:00Z'),
      new Date('2026-07-31T00:00:00Z'),
      {},
      false,
      new Date('2026-06-15T00:00:00Z'),
      'academic-uuid-1',
      new Date('2026-06-01T00:00:00Z'),
      new Date('2026-06-01T00:00:00Z'),
    );

    mockInternshipRepo = {
      findById: vi.fn().mockResolvedValue(dummyInternship),
      update: vi.fn().mockResolvedValue(undefined),
    };
    mockHistoryRepo = { create: vi.fn().mockResolvedValue(undefined) };
    mockTokenRepo = {
      invalidatePreviousTokens: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(undefined),
    };
    mockCompanyRepo = {
      findById: vi.fn().mockResolvedValue({
        id: companyId,
        name: 'Acme Corp',
        contactEmail: 'contact@acme.corp',
      }),
    };
    mockTokenGenerator = {
      generateRandomToken: vi.fn().mockReturnValue('mock-plain-token-32-chars-long'),
    };
    mockEmailSender = { send: vi.fn().mockResolvedValue(undefined) };
    mockConfig = {
      get: vi.fn().mockResolvedValue('http://localhost:5173'),
    };
    mockDateProvider = {
      now: vi.fn().mockReturnValue(new Date('2026-08-01T10:00:00Z')),
    };
    mockLogger = { log: vi.fn() };

    mockCompletionPersistence = {
      persistTransaction: vi.fn().mockResolvedValue(undefined),
    };

    useCase = new CompleteInternshipUseCase(
      mockInternshipRepo,
      mockHistoryRepo,
      mockTokenRepo,
      mockCompanyRepo,
      mockTokenGenerator,
      mockEmailSender,
      mockConfig,
      mockDateProvider,
      mockLogger,
      mockCompletionPersistence,
    );
  });

  it('transitions to PENDING_EVALUATION, creates fresh 15-day token, and enqueues outbox row inside transaction', async () => {
    const result = await useCase.execute(internshipId, studentId);

    expect(result.status).toBe(InternshipStatus.PENDING_EVALUATION);
    expect(result.token).toBe('mock-plain-token-32-chars-long');
    expect(result.expiresAt.getTime()).toBe(
      new Date('2026-08-01T10:00:00Z').getTime() + 15 * 24 * 60 * 60 * 1000,
    );

    expect(mockCompletionPersistence.persistTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        internship: expect.any(Internship),
        previousStatus: InternshipStatus.ONGOING,
        currentUserId: studentId,
        now: new Date('2026-08-01T10:00:00Z'),
        expiresAt: result.expiresAt,
        supervisorEmail: null,
        companyContactEmail: 'contact@acme.corp',
        evaluationLink:
          'http://localhost:5173/employer/evaluate/mock-plain-token-32-chars-long',
      }),
    );
    expect(mockLogger.log).toHaveBeenCalledWith(
      'CompleteInternshipUseCase',
      `Employer evaluation token generated: mock-plain-token-32-chars-long (expires: ${result.expiresAt.toISOString()})`,
    );
  });

  it('rejects a missing internship before generating tokens or writing', async () => {
    mockInternshipRepo.findById.mockResolvedValueOnce(null);

    await expect(useCase.execute(internshipId, studentId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
    });

    expect(mockDateProvider.now).not.toHaveBeenCalled();
    expect(mockTokenGenerator.generateRandomToken).not.toHaveBeenCalled();
    expect(mockCompanyRepo.findById).not.toHaveBeenCalled();
    expect(mockCompletionPersistence.persistTransaction).not.toHaveBeenCalled();
  });

  it('rejects a different student before generating tokens or writing', async () => {
    await expect(useCase.execute(internshipId, 'another-student')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      statusCode: 403,
    });

    expect(mockDateProvider.now).not.toHaveBeenCalled();
    expect(mockTokenGenerator.generateRandomToken).not.toHaveBeenCalled();
    expect(mockCompanyRepo.findById).not.toHaveBeenCalled();
    expect(mockCompletionPersistence.persistTransaction).not.toHaveBeenCalled();
  });

  it('uses the existing repository and direct-email fallback when no DataSource is provided', async () => {
    const fallbackUseCase = new CompleteInternshipUseCase(
      mockInternshipRepo,
      mockHistoryRepo,
      mockTokenRepo,
      mockCompanyRepo,
      mockTokenGenerator,
      mockEmailSender,
      mockConfig,
      mockDateProvider,
      mockLogger,
    );

    const result = await fallbackUseCase.execute(internshipId, studentId);

    expect(result.status).toBe(InternshipStatus.PENDING_EVALUATION);
    expect(mockInternshipRepo.update).toHaveBeenCalledOnce();
    expect(mockHistoryRepo.create).toHaveBeenCalledOnce();
    expect(mockTokenRepo.create).toHaveBeenCalledOnce();
    expect(mockTokenRepo.invalidatePreviousTokens).not.toHaveBeenCalled();
    expect(mockEmailSender.send).toHaveBeenCalledWith({
      to: 'contact@acme.corp',
      subject: 'Öğrenci Staj Değerlendirme Anketi',
      html: expect.stringContaining('/employer/evaluate/mock-plain-token-32-chars-long'),
    });
    expect(mockCompletionPersistence.persistTransaction).not.toHaveBeenCalled();
  });

  it('retains fallback writes when direct email delivery fails afterward', async () => {
    const fallbackUseCase = new CompleteInternshipUseCase(
      mockInternshipRepo,
      mockHistoryRepo,
      mockTokenRepo,
      mockCompanyRepo,
      mockTokenGenerator,
      mockEmailSender,
      mockConfig,
      mockDateProvider,
      mockLogger,
    );
    const emailError = new Error('email provider unavailable');
    mockEmailSender.send.mockRejectedValueOnce(emailError);

    await expect(
      fallbackUseCase.execute(internshipId, studentId),
    ).rejects.toBe(emailError);

    expect(mockInternshipRepo.update).toHaveBeenCalledOnce();
    expect(mockHistoryRepo.create).toHaveBeenCalledOnce();
    expect(mockTokenRepo.create).toHaveBeenCalledOnce();
    expect(mockEmailSender.send).toHaveBeenCalledOnce();
    expect(mockCompletionPersistence.persistTransaction).not.toHaveBeenCalled();
  });
});
