import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { ApplicationDocument } from '../../../domain/entities/application-document.entity';
import { ApplicationDocumentStatus } from '../../../domain/enums/application-document-status.enum';
import { AcceptApplicationDocumentUseCase } from './accept-application-document.use-case';
import { RejectApplicationDocumentUseCase } from './reject-application-document.use-case';

const now = new Date('2026-11-12T12:00:00.000Z');

function makeDocument(status = ApplicationDocumentStatus.PENDING) {
  return new ApplicationDocument(
    'document-1', 'internship-1', 'type-1', 'stored/path/file.pdf', 'file.pdf', status,
    'old reason', 2, new Date('2026-10-01T10:00:00.000Z'), new Date('2026-10-02T10:00:00.000Z'),
  );
}

function createUseCases(options: {
  document?: ApplicationDocument | null;
  departmentId?: string;
} = {}) {
  const applicationDocuments = {
    findById: vi.fn().mockResolvedValue(options.document === undefined ? makeDocument() : options.document),
    update: vi.fn().mockImplementation(async (document) => document),
  };
  const internships = {
    findById: vi.fn().mockResolvedValue({ departmentId: options.departmentId ?? 'department-1' }),
  };
  const dates = { now: vi.fn().mockReturnValue(now) };
  return {
    accept: new AcceptApplicationDocumentUseCase(applicationDocuments as never, internships as never, dates),
    reject: new RejectApplicationDocumentUseCase(applicationDocuments as never, internships as never, dates),
    applicationDocuments,
    internships,
    dates,
  };
}

const input = { documentId: 'document-1', academicId: 'academic-1', academicDepartmentId: 'department-1' };

describe('application-document review use cases', () => {
  it('accepts a pending document while preserving its existing fields and timestamps', async () => {
    const context = createUseCases();

    await expect(context.accept.execute(input)).resolves.toBeUndefined();

    const saved = context.applicationDocuments.update.mock.calls[0][0] as ApplicationDocument;
    expect(saved).toMatchObject({
      id: 'document-1', internshipId: 'internship-1', documentTypeId: 'type-1',
      filePath: 'stored/path/file.pdf', originalFilename: 'file.pdf',
      status: ApplicationDocumentStatus.ACCEPTED, rejectionReason: null,
      versionNumber: 2, uploadedAt: new Date('2026-10-01T10:00:00.000Z'), updatedAt: now,
    });
    expect(context.dates.now).toHaveBeenCalledOnce();
  });

  it('rejects a pending document with the trimmed reason and existing fields', async () => {
    const context = createUseCases();

    await expect(context.reject.execute({ ...input, reason: '  Please rescan  ' })).resolves.toBeUndefined();

    const saved = context.applicationDocuments.update.mock.calls[0][0] as ApplicationDocument;
    expect(saved).toMatchObject({
      id: 'document-1', internshipId: 'internship-1', documentTypeId: 'type-1',
      filePath: 'stored/path/file.pdf', originalFilename: 'file.pdf',
      status: ApplicationDocumentStatus.REJECTED, rejectionReason: 'Please rescan',
      versionNumber: 2, uploadedAt: new Date('2026-10-01T10:00:00.000Z'), updatedAt: now,
    });
  });

  it('requires a pending document and a matching academic department', async () => {
    const wrongDepartment = createUseCases({ departmentId: 'department-2' });
    await expect(wrongDepartment.accept.execute(input))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Academic cannot review documents of other departments', 403));
    expect(wrongDepartment.applicationDocuments.update).not.toHaveBeenCalled();

    const alreadyAccepted = createUseCases({ document: makeDocument(ApplicationDocumentStatus.ACCEPTED) });
    await expect(alreadyAccepted.reject.execute({ ...input, reason: 'reason' }))
      .rejects.toMatchObject(new DomainException('INVALID_STATE_TRANSITION', 'Only pending documents can be rejected', 409));
    expect(alreadyAccepted.applicationDocuments.update).not.toHaveBeenCalled();
  });

  it('preserves missing document and missing internship errors', async () => {
    const missingDocument = createUseCases({ document: null });
    await expect(missingDocument.accept.execute(input))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Application document not found', 404));
    expect(missingDocument.internships.findById).not.toHaveBeenCalled();

    const missingInternship = createUseCases();
    missingInternship.internships.findById.mockResolvedValue(null);
    await expect(missingInternship.reject.execute({ ...input, reason: 'reason' }))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found', 404));
    expect(missingInternship.applicationDocuments.update).not.toHaveBeenCalled();
  });

  it('requires a non-blank rejection reason without calling the clock or repository update', async () => {
    const context = createUseCases();

    await expect(context.reject.execute({ ...input, reason: '  ' }))
      .rejects.toMatchObject(new DomainException('VALIDATION_ERROR', 'Rejection reason is required', 400));
    expect(context.dates.now).not.toHaveBeenCalled();
    expect(context.applicationDocuments.update).not.toHaveBeenCalled();
  });
});
