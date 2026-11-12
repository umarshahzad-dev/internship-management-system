import { createHash } from 'crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SubmitInternshipUseCase } from './submit-internship.use-case';

const now = new Date('2026-01-01T09:00:00.000Z');
const plainToken = 'test-token-value-for-unit-test';

function createInternship(status: InternshipStatus, studentId = 'student-1') {
  return new Internship(
    'internship-1',
    'department-1',
    studentId,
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

function createUseCase(options: {
  internship?: Internship | null;
  requiredDocumentTypes?: Array<{ id: string; name: string; isRequired: boolean; source: DocumentSource }>;
  uploadedDocuments?: Array<{ documentTypeId: string }>;
} = {}) {
  const internship = options.internship ?? createInternship(InternshipStatus.DRAFT);
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(internship),
    update: vi.fn(),
  };
  const employerTokenRepository = { create: vi.fn() };
  const companyRepository = {
    findById: vi.fn().mockResolvedValue({
      id: 'company-1',
      name: 'Example Company',
      contactEmail: 'employer@example.test',
    }),
  };
  const documentTypeRepository = {
    findByDepartment: vi.fn().mockResolvedValue(options.requiredDocumentTypes ?? []),
  };
  const applicationDocumentRepository = {
    findLatestByInternship: vi.fn().mockResolvedValue(options.uploadedDocuments ?? []),
  };
  const tokenGenerator = { generateRandomToken: vi.fn().mockReturnValue(plainToken) };
  const emailSender = { send: vi.fn().mockResolvedValue(undefined) };
  const config = { get: vi.fn().mockResolvedValue('https://portal.example.test,https://backup.example.test') };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const useCase = new SubmitInternshipUseCase(
    internshipRepository as never,
    employerTokenRepository as never,
    companyRepository as never,
    documentTypeRepository as never,
    applicationDocumentRepository as never,
    tokenGenerator as never,
    emailSender as never,
    config as never,
    dateProvider as never,
    logger as never,
  );

  return {
    useCase,
    internship,
    internshipRepository,
    employerTokenRepository,
    companyRepository,
    documentTypeRepository,
    applicationDocumentRepository,
    tokenGenerator,
    emailSender,
    config,
    dateProvider,
    logger,
  };
}

describe('SubmitInternshipUseCase', () => {
  afterEach(() => vi.restoreAllMocks());

  it('rejects a different student before document access or writes', async () => {
    const { useCase, internshipRepository, documentTypeRepository, employerTokenRepository } = createUseCase();

    await expect(useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-2' }))
      .rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });

    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(documentTypeRepository.findByDepartment).not.toHaveBeenCalled();
    expect(employerTokenRepository.create).not.toHaveBeenCalled();
  });

  it('requires each required external upload before advancing the application', async () => {
    const { useCase, internshipRepository, employerTokenRepository, documentTypeRepository, applicationDocumentRepository } = createUseCase({
      requiredDocumentTypes: [{
        id: 'required-1',
        name: 'Kimlik',
        isRequired: true,
        source: DocumentSource.EXTERNAL_UPLOAD,
      }],
    });

    await expect(useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });

    expect(applicationDocumentRepository.findLatestByInternship).toHaveBeenCalledWith('internship-1');
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(employerTokenRepository.create).not.toHaveBeenCalled();
  });

  it('moves a draft to employer review, creates a 72-hour hashed token, and sends the first configured frontend link', async () => {
    const {
      useCase,
      internship,
      internshipRepository,
      employerTokenRepository,
      companyRepository,
      tokenGenerator,
      emailSender,
      config,
      dateProvider,
      logger,
    } = createUseCase();

    await useCase.execute({ internshipId: internship.id, currentUserId: 'student-1' });

    expect(internship.status).toBe(InternshipStatus.PENDING_EMPLOYER);
    expect(internshipRepository.update).toHaveBeenCalledWith(internship);
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(tokenGenerator.generateRandomToken).toHaveBeenCalledWith(32);
    expect(employerTokenRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      tokenHash: createHash('sha256').update(plainToken).digest('hex'),
      internshipId: internship.id,
      type: EmployerTokenType.APPLICATION_APPROVAL,
      expiresAt: new Date(now.getTime() + 72 * 60 * 60 * 1000),
      isUsed: false,
      createdAt: now,
    }));
    expect(companyRepository.findById).toHaveBeenCalledWith('company-1');
    expect(config.get).toHaveBeenCalledWith('FRONTEND_URLS', 'http://localhost:5173');
    expect(emailSender.send).toHaveBeenCalledWith({
      to: 'employer@example.test',
      subject: 'Staj Başvurusu Onayı Gerekiyor',
      html: expect.stringContaining('https://portal.example.test/employer/approve/test-token-value-for-unit-test'),
    });
    expect(logger.log).toHaveBeenCalledWith(
      'SubmitInternshipUseCase',
      `Employer approval token: ${plainToken}`,
    );
  });

  it('keeps the existing state and token writes when the company lookup fails afterward', async () => {
    const { useCase, internshipRepository, employerTokenRepository, companyRepository, emailSender } = createUseCase();
    companyRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });

    expect(internshipRepository.update).toHaveBeenCalledOnce();
    expect(employerTokenRepository.create).toHaveBeenCalledOnce();
    expect(emailSender.send).not.toHaveBeenCalled();
  });

  it('warns and returns when the company has no contact email', async () => {
    const { useCase, companyRepository, emailSender, logger } = createUseCase();
    companyRepository.findById.mockResolvedValue({
      id: 'company-1',
      name: 'Example Company',
      contactEmail: null,
    });

    await expect(useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }))
      .resolves.toBeUndefined();

    expect(emailSender.send).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(
      'SubmitInternshipUseCase',
      expect.stringContaining('Company Example Company has no contact email.'),
    );
  });

  it('swallows email delivery errors and logs the current failure message', async () => {
    const { useCase, emailSender, logger } = createUseCase();
    emailSender.send.mockRejectedValueOnce(new Error('mail service unavailable'));

    await expect(useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }))
      .resolves.toBeUndefined();

    expect(logger.error).toHaveBeenCalledWith(
      'SubmitInternshipUseCase',
      'Failed to send employer approval email to employer@example.test',
      expect.any(String),
    );
  });
});
