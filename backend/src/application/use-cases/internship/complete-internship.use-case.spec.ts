import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CompleteInternshipUseCase } from './complete-internship.use-case';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { Internship } from '../../../domain/entities/internship.entity';
import { EmployerTokenEntity } from '../../../infrastructure/database/entities/employer-token.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../../../infrastructure/database/entities/notification-outbox.entity';
import { InternshipEntity } from '../../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../../infrastructure/database/entities/internship-status-history.entity';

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
  let mockDataSource: any;
  let savedEntities: any[];
  let updatedCalls: any[];
  let transactionEvents: string[];

  const studentId = 'student-uuid-1';
  const internshipId = 'internship-uuid-1';
  const companyId = 'company-uuid-1';

  beforeEach(() => {
    savedEntities = [];
    updatedCalls = [];
    transactionEvents = [];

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

    const fakeManager = {
      update: vi.fn().mockImplementation(async (target, criteria, partial) => {
        updatedCalls.push({ target, criteria, partial });
        transactionEvents.push('invalidate-tokens');
        return { affected: 1 };
      }),
      create: vi.fn().mockImplementation((target, data) => ({ ...data })),
      save: vi.fn().mockImplementation(async (target, entity) => {
        savedEntities.push({ target, entity });
        transactionEvents.push(target.name);
        return entity;
      }),
    };

    mockDataSource = {
      transaction: vi.fn().mockImplementation(async (cb: any) => cb(fakeManager)),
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
      mockDataSource,
    );
  });

  it('transitions to PENDING_EVALUATION, creates fresh 15-day token, and enqueues outbox row inside transaction', async () => {
    const result = await useCase.execute(internshipId, studentId);

    expect(result.status).toBe(InternshipStatus.PENDING_EVALUATION);
    expect(result.token).toBe('mock-plain-token-32-chars-long');
    expect(result.expiresAt.getTime()).toBe(
      new Date('2026-08-01T10:00:00Z').getTime() + 15 * 24 * 60 * 60 * 1000,
    );

    // Assert transaction was invoked
    expect(mockDataSource.transaction).toHaveBeenCalled();

    // 1. Invalidation of prior tokens
    const tokenUpdate = updatedCalls.find((c) => c.target === EmployerTokenEntity);
    expect(tokenUpdate).toBeDefined();
    expect(tokenUpdate.criteria).toEqual({ internshipId, isUsed: false });
    expect(tokenUpdate.partial.isUsed).toBe(true);

    // 2. Fresh EmployerToken row saved
    const tokenSave = savedEntities.find((s) => s.target === EmployerTokenEntity);
    expect(tokenSave).toBeDefined();
    expect(tokenSave.entity.internshipId).toBe(internshipId);
    expect(tokenSave.entity.tokenType).toBe('EVALUATION');
    expect(tokenSave.entity.isUsed).toBe(false);
    expect(tokenSave.entity.expiresAt).toEqual(result.expiresAt);

    // 3. Internship saved with PENDING_EVALUATION
    const internshipSave = savedEntities.find((s) => s.target === InternshipEntity);
    expect(internshipSave).toBeDefined();
    expect(internshipSave.entity.status).toBe(InternshipStatus.PENDING_EVALUATION);

    // 4. Status history saved
    const historySave = savedEntities.find((s) => s.target === InternshipStatusHistoryEntity);
    expect(historySave).toBeDefined();
    expect(historySave.entity.toStatus).toBe(InternshipStatus.PENDING_EVALUATION);
    expect(historySave.entity.fromStatus).toBe(InternshipStatus.ONGOING);

    // 5. Outbox row enqueued
    const outboxSave = savedEntities.find((s) => s.target === NotificationOutboxEntity);
    expect(outboxSave).toBeDefined();
    expect(outboxSave.entity.recipientEmail).toBe('contact@acme.corp');
    expect(outboxSave.entity.subject).toBe('Öğrenci Staj Değerlendirme Anketi');
    expect(outboxSave.entity.body).toContain('mock-plain-token-32-chars-long');
    expect(outboxSave.entity.status).toBe(OutboxStatus.PENDING);
    expect(transactionEvents).toEqual([
      'invalidate-tokens',
      EmployerTokenEntity.name,
      InternshipEntity.name,
      InternshipStatusHistoryEntity.name,
      NotificationOutboxEntity.name,
    ]);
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
    expect(mockDataSource.transaction).not.toHaveBeenCalled();
  });

  it('rejects a different student before generating tokens or writing', async () => {
    await expect(useCase.execute(internshipId, 'another-student')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      statusCode: 403,
    });

    expect(mockDateProvider.now).not.toHaveBeenCalled();
    expect(mockTokenGenerator.generateRandomToken).not.toHaveBeenCalled();
    expect(mockCompanyRepo.findById).not.toHaveBeenCalled();
    expect(mockDataSource.transaction).not.toHaveBeenCalled();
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
    expect(mockDataSource.transaction).not.toHaveBeenCalled();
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
  });
});
