import { describe, expect, it, vi } from 'vitest';
import { ApproveInternshipUseCase } from './approve-internship.use-case';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';

describe('ApproveInternshipUseCase', () => {
  it('requires accepted external documents before approving an internship', async () => {
    const now = new Date('2026-01-01T09:00:00.000Z');
    const internship = new Internship(
      'internship-1',
      'department-1',
      'student-1',
      'company-1',
      InternshipStatus.PENDING_COMMISSION,
      new Date('2026-02-01'),
      new Date('2026-02-15'),
      {},
      false,
      null,
      null,
      now,
      now,
    );
    const internshipRepository = {
      findById: vi.fn().mockResolvedValue(internship),
      update: vi.fn(),
    };
    const historyRepository = { create: vi.fn() };
    const documentRepository = {
      findAcceptedByInternship: vi.fn().mockResolvedValue([]),
    };
    const documentTypeRepository = {
      findByDepartment: vi.fn().mockResolvedValue([{
        id: 'required-1',
        name: 'Kimlik',
        isRequired: true,
        source: DocumentSource.EXTERNAL_UPLOAD,
      }]),
    };
    const sgkRepository = {
      findByInternship: vi.fn(),
      create: vi.fn(),
    };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const useCase = new ApproveInternshipUseCase(
      internshipRepository as never,
      historyRepository as never,
      documentRepository as never,
      documentTypeRepository as never,
      sgkRepository as never,
      dateProvider as never,
    );

    await expect(useCase.execute(internship.id, 'academic-1'))
      .rejects.toMatchObject({ code: 'REQUIRED_DOCUMENTS_MISSING', statusCode: 409 });

    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
    expect(sgkRepository.findByInternship).not.toHaveBeenCalled();
  });

  it('approves the internship, records history, and queues SGK when requirements are met', async () => {
    const now = new Date('2026-01-01T09:00:00.000Z');
    const internship = new Internship(
      'internship-1',
      'department-1',
      'student-1',
      'company-1',
      InternshipStatus.PENDING_COMMISSION,
      new Date('2026-02-01'),
      new Date('2026-02-15'),
      {},
      false,
      null,
      null,
      now,
      now,
    );
    const internshipRepository = {
      findById: vi.fn().mockResolvedValue(internship),
      update: vi.fn(),
    };
    const historyRepository = { create: vi.fn() };
    const documentRepository = {
      findAcceptedByInternship: vi.fn().mockResolvedValue([{ documentTypeId: 'required-1' }]),
    };
    const documentTypeRepository = {
      findByDepartment: vi.fn().mockResolvedValue([
        {
          id: 'required-1',
          name: 'Kimlik',
          isRequired: true,
          source: DocumentSource.EXTERNAL_UPLOAD,
        },
        {
          id: 'generated-1',
          name: 'Başvuru Formu',
          isRequired: true,
          source: DocumentSource.SYSTEM_GENERATED,
        },
      ]),
    };
    const sgkRepository = {
      findByInternship: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
    };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const useCase = new ApproveInternshipUseCase(
      internshipRepository as never,
      historyRepository as never,
      documentRepository as never,
      documentTypeRepository as never,
      sgkRepository as never,
      dateProvider as never,
    );

    await useCase.execute(internship.id, 'academic-1');

    expect(internshipRepository.update).toHaveBeenCalledWith(internship);
    expect(internship.status).toBe(InternshipStatus.APPROVED_PENDING_SGK);
    expect(internship.approvedBy).toBe('academic-1');
    expect(internship.approvedAt).toBe(now);
    expect(historyRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: InternshipStatus.PENDING_COMMISSION,
      toStatus: InternshipStatus.APPROVED_PENDING_SGK,
      changedBy: 'academic-1',
      changedAt: now,
    }));
    expect(sgkRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      status: SgkStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    }));
  });

  it('does not duplicate the automatic SGK queue when one already exists', async () => {
    const now = new Date('2026-01-01T09:00:00.000Z');
    const internship = new Internship(
      'internship-1',
      'department-1',
      'student-1',
      'company-1',
      InternshipStatus.PENDING_COMMISSION,
      new Date('2026-02-01'),
      new Date('2026-02-15'),
      {},
      false,
      null,
      null,
      now,
      now,
    );
    const sgk = {
      id: 'sgk-1',
      internshipId: internship.id,
      status: SgkStatus.PENDING,
      documentPath: null,
    };
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship), update: vi.fn() };
    const historyRepository = { create: vi.fn() };
    const documentRepository = { findAcceptedByInternship: vi.fn().mockResolvedValue([{ documentTypeId: 'required-1' }]) };
    const documentTypeRepository = { findByDepartment: vi.fn().mockResolvedValue([{ id: 'required-1', isRequired: true, source: 'EXTERNAL_UPLOAD', name: 'Kimlik' }]) };
    const sgkRepository = { findByInternship: vi.fn().mockResolvedValue(sgk), create: vi.fn() };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const useCase = new ApproveInternshipUseCase(
      internshipRepository as never,
      historyRepository as never,
      documentRepository as never,
      documentTypeRepository as never,
      sgkRepository as never,
      dateProvider as never,
    );

    await useCase.execute(internship.id, 'academic-1');

    expect(sgkRepository.findByInternship).toHaveBeenCalledWith(internship.id);
    expect(sgkRepository.create).not.toHaveBeenCalled();
  });
});
