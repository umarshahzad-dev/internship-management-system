import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { ApplicationDocument } from '../../../domain/entities/application-document.entity';
import { Internship } from '../../../domain/entities/internship.entity';
import { ApplicationDocumentStatus } from '../../../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { DownloadApplicationDocumentUseCase } from './download-application-document.use-case';

function makeInternship(departmentId = 'department-1') {
  return new Internship(
    'internship-1', departmentId, 'student-1', 'company-1', InternshipStatus.APPROVED_PENDING_SGK,
    new Date('2026-06-01T00:00:00.000Z'), new Date('2026-06-30T00:00:00.000Z'),
    {}, false, null, null, new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-01T00:00:00.000Z'),
  );
}

function makeDocument(filename = 'approval.pdf', internshipId = 'internship-1') {
  return new ApplicationDocument(
    'document-1', internshipId, 'document-type-1', 'student-1/internship-1/approval',
    filename, ApplicationDocumentStatus.ACCEPTED, null, 1,
    new Date('2026-06-01T00:00:00.000Z'), new Date('2026-06-01T00:00:00.000Z'),
  );
}

function createUseCase(options: {
  internship?: Internship | null;
  document?: ApplicationDocument | null;
  bytes?: Buffer;
} = {}) {
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(options.internship === undefined ? makeInternship() : options.internship),
  };
  const documentRepository = {
    findById: vi.fn().mockResolvedValue(options.document === undefined ? makeDocument() : options.document),
  };
  const fileStorage = { get: vi.fn().mockResolvedValue(options.bytes ?? Buffer.from('file-bytes')) };
  return {
    useCase: new DownloadApplicationDocumentUseCase(
      documentRepository as never, internshipRepository as never, fileStorage as never,
    ),
    internshipRepository,
    documentRepository,
    fileStorage,
  };
}

const input = {
  internshipId: 'internship-1', documentId: 'document-1',
  userRole: UserRole.ACADEMIC, userDepartmentId: 'department-1',
};

describe('DownloadApplicationDocumentUseCase', () => {
  it('allows same-department academic staff and returns existing PDF metadata and bytes', async () => {
    const bytes = Buffer.from('pdf bytes');
    const context = createUseCase({ bytes });

    await expect(context.useCase.execute(input)).resolves.toEqual({
      buffer: bytes, filename: 'approval.pdf', mimeType: 'application/pdf',
    });
    expect(context.documentRepository.findById).toHaveBeenCalledWith('document-1');
    expect(context.fileStorage.get).toHaveBeenCalledWith('student-1/internship-1/approval');
  });

  it('denies academic and administrative users without matching department scope before file access', async () => {
    for (const userRole of [UserRole.ACADEMIC, UserRole.ADMINISTRATIVE]) {
      const context = createUseCase();
      await expect(context.useCase.execute({ ...input, userRole, userDepartmentId: null }))
        .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Access denied to other department records'));
      expect(context.documentRepository.findById).not.toHaveBeenCalled();
      expect(context.fileStorage.get).not.toHaveBeenCalled();
    }
  });

  it('preserves the administrator path with no department check', async () => {
    const context = createUseCase();

    await expect(context.useCase.execute({
      ...input, userRole: UserRole.ADMIN, userDepartmentId: null,
    })).resolves.toMatchObject({ filename: 'approval.pdf' });
    expect(context.documentRepository.findById).toHaveBeenCalledOnce();
    expect(context.fileStorage.get).toHaveBeenCalledOnce();
  });

  it('denies students with missing or mismatched userId and denies unknown roles before file access', async () => {
    for (const deniedInput of [
      { ...input, userRole: UserRole.STUDENT, userId: undefined },
      { ...input, userRole: UserRole.STUDENT, userId: 'student-other' },
      { ...input, userRole: 'GUEST', userId: 'student-1' },
    ]) {
      const context = createUseCase();
      await expect(context.useCase.execute(deniedInput)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      expect(context.documentRepository.findById).not.toHaveBeenCalled();
      expect(context.fileStorage.get).not.toHaveBeenCalled();
    }

    const owner = createUseCase();
    await expect(owner.useCase.execute({
      ...input, userRole: UserRole.STUDENT, userId: 'student-1',
    })).resolves.toMatchObject({ filename: 'approval.pdf' });
  });

  it('returns not found for a missing internship before reading the document', async () => {
    const context = createUseCase({ internship: null });

    await expect(context.useCase.execute(input))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found'));
    expect(context.documentRepository.findById).not.toHaveBeenCalled();
    expect(context.fileStorage.get).not.toHaveBeenCalled();
  });

  it('returns not found for a missing document or a document owned by another internship', async () => {
    const missing = createUseCase({ document: null });
    await expect(missing.useCase.execute(input))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Document not found'));
    expect(missing.fileStorage.get).not.toHaveBeenCalled();

    const mismatched = createUseCase({ document: makeDocument('other.pdf', 'internship-2') });
    await expect(mismatched.useCase.execute(input))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Document not found'));
    expect(mismatched.fileStorage.get).not.toHaveBeenCalled();
  });

  it.each([
    ['scan.PNG', 'image/png'],
    ['scan.jpg', 'image/jpeg'],
    ['scan.JPEG', 'image/jpeg'],
    ['scan.docx', 'application/octet-stream'],
  ])('maps %s to its existing MIME type', async (filename, mimeType) => {
    const context = createUseCase({ document: makeDocument(filename) });

    await expect(context.useCase.execute(input)).resolves.toMatchObject({ filename, mimeType });
  });
});
