import { describe, expect, it, vi } from 'vitest';
import { ListApplicationDocumentsUseCase } from './list-application-documents.use-case';
import { ApplicationDocumentStatus } from '../../../domain/enums/application-document-status.enum';
import { DomainException } from '../../../common/exceptions/domain.exception';

describe('ListApplicationDocumentsUseCase', () => {
  it('projects document type metadata for review and checklist clients', async () => {
    const applicationDocumentRepository = {
      findLatestByInternship: vi.fn().mockResolvedValue([
        {
          id: 'document-1',
          internshipId: 'internship-1',
          documentTypeId: 'type-1',
          status: ApplicationDocumentStatus.PENDING,
          versionNumber: 2,
          originalFilename: 'kimlik.pdf',
          rejectionReason: null,
          uploadedAt: new Date('2026-01-02T10:00:00.000Z'),
        },
      ]),
    };
    const internshipRepository = {
      findById: vi.fn().mockResolvedValue({ departmentId: 'department-1', studentId: 'student-1' }),
    };
    const documentTypeRepository = {
      findById: vi.fn().mockResolvedValue({ name: 'Kimlik Fotokopisi', isRequired: true, source: 'EXTERNAL_UPLOAD' }),
    };

    const result = await new ListApplicationDocumentsUseCase(
      applicationDocumentRepository as never,
      internshipRepository as never,
      documentTypeRepository as never,
    ).execute({
      internshipId: 'internship-1',
      currentUserId: 'academic-1',
      currentUserRole: 'ACADEMIC',
      currentUserDepartmentId: 'department-1',
    });

    expect(result[0]).toMatchObject({
      documentTypeName: 'Kimlik Fotokopisi',
      documentTypeIsRequired: true,
      documentTypeSource: 'EXTERNAL_UPLOAD',
      versionNumber: 2,
    });
  });

  it('allows the owning student and returns document metadata in repository order', async () => {
    const applicationDocumentRepository = {
      findLatestByInternship: vi.fn().mockResolvedValue([
        {
          id: 'document-1', internshipId: 'internship-1', documentTypeId: 'type-1',
          status: ApplicationDocumentStatus.PENDING, versionNumber: 3,
          originalFilename: 'latest.pdf', rejectionReason: 'old reason',
          uploadedAt: new Date('2026-01-02T10:00:00.000Z'),
        },
        {
          id: 'document-2', internshipId: 'internship-1', documentTypeId: 'type-2',
          status: ApplicationDocumentStatus.ACCEPTED, versionNumber: 1,
          originalFilename: 'accepted.pdf', rejectionReason: null,
          uploadedAt: new Date('2026-01-03T10:00:00.000Z'),
        },
      ]),
    };
    const internshipRepository = {
      findById: vi.fn().mockResolvedValue({ departmentId: 'department-1', studentId: 'student-1' }),
    };
    const documentTypeRepository = { findById: vi.fn().mockResolvedValue(null) };

    const result = await new ListApplicationDocumentsUseCase(
      applicationDocumentRepository as never,
      internshipRepository as never,
      documentTypeRepository as never,
    ).execute({
      internshipId: 'internship-1', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    });

    expect(result.map((document) => document.id)).toEqual(['document-1', 'document-2']);
    expect(result[0]).toMatchObject({
      versionNumber: 3, originalFilename: 'latest.pdf', rejectionReason: 'old reason',
      uploadedAt: '2026-01-02T10:00:00.000Z',
    });
    expect(result[0].documentTypeName).toBeUndefined();
    expect(applicationDocumentRepository.findLatestByInternship).toHaveBeenCalledWith('internship-1');
  });

  it.each([
    ['STUDENT', 'student-2', null, 'Only owner can view documents'],
    ['ACADEMIC', 'academic-1', 'department-2', 'User cannot view documents of other departments'],
    ['ACADEMIC', 'academic-1', null, 'User cannot view documents of other departments'],
    ['ADMIN', 'admin-1', null, 'Insufficient permissions'],
  ])('denies role=%s outside its current access rules', async (role, userId, departmentId, message) => {
    const applicationDocumentRepository = { findLatestByInternship: vi.fn() };
    const internshipRepository = {
      findById: vi.fn().mockResolvedValue({ departmentId: 'department-1', studentId: 'student-1' }),
    };
    const useCase = new ListApplicationDocumentsUseCase(
      applicationDocumentRepository as never, internshipRepository as never,
    );

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: userId,
      currentUserRole: role, currentUserDepartmentId: departmentId,
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', message, 403));
    expect(applicationDocumentRepository.findLatestByInternship).not.toHaveBeenCalled();
  });

  it('returns not found before listing documents when the internship is missing', async () => {
    const applicationDocumentRepository = { findLatestByInternship: vi.fn() };
    const internshipRepository = { findById: vi.fn().mockResolvedValue(null) };
    const useCase = new ListApplicationDocumentsUseCase(
      applicationDocumentRepository as never, internshipRepository as never,
    );

    await expect(useCase.execute({
      internshipId: 'missing', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found', 404));
    expect(applicationDocumentRepository.findLatestByInternship).not.toHaveBeenCalled();
  });
});
