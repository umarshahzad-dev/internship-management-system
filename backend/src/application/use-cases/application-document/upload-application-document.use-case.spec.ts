import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { ApplicationDocument } from '../../../domain/entities/application-document.entity';
import { ApplicationDocumentStatus } from '../../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { UploadApplicationDocumentUseCase } from './upload-application-document.use-case';
import { UploadedFileInput } from '../../types/uploaded-file.input';

const now = new Date('2026-11-12T12:00:00.000Z');

function createUseCase(options: {
  source?: DocumentSource;
  ownerId?: string;
  status?: InternshipStatus;
  locked?: boolean;
  existing?: ApplicationDocument | null;
  failWrite?: boolean;
} = {}) {
  const internships = {
    findById: vi.fn().mockResolvedValue({
      id: 'internship-1',
      studentId: options.ownerId ?? 'student-1',
      status: options.status ?? InternshipStatus.DRAFT,
      locked: options.locked ?? false,
    }),
  };
  const documentTypes = {
    findById: vi.fn().mockResolvedValue({ source: options.source ?? DocumentSource.EXTERNAL_UPLOAD }),
  };
  const documents = {
    findLatestByInternshipAndType: vi.fn().mockResolvedValue(options.existing === undefined ? null : options.existing),
    create: vi.fn().mockImplementation(async (document) => {
      if (options.failWrite) throw new Error('document create failed');
      return document;
    }),
    update: vi.fn().mockImplementation(async (document) => {
      if (options.failWrite) throw new Error('document update failed');
      return document;
    }),
  };
  const storage = { save: vi.fn().mockResolvedValue('stored/application-documents/generated.pdf') };
  const dates = { now: vi.fn().mockReturnValue(now) };
  return {
    useCase: new UploadApplicationDocumentUseCase(
      documents as never, internships as never, documentTypes as never, storage as never, dates,
    ),
    internships,
    documentTypes,
    documents,
    storage,
    dates,
  };
}

const input = {
  userId: 'student-1',
  internshipId: 'internship-1',
  documentTypeId: 'type-1',
  file: {
    originalname: 'passport.PDF',
    mimetype: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\npdf bytes'),
  } as UploadedFileInput,
};

describe('UploadApplicationDocumentUseCase', () => {
  it('creates a first pending version and preserves storage and repository call order', async () => {
    const context = createUseCase();

    await expect(context.useCase.execute(input)).resolves.toMatchObject({
      id: expect.any(String),
      filePath: 'stored/application-documents/generated.pdf',
      status: ApplicationDocumentStatus.PENDING,
      versionNumber: 1,
    });

    expect(context.storage.save).toHaveBeenCalledWith(input.file.buffer, 'application-documents', expect.stringMatching(/\.pdf$/));
    expect(context.documents.findLatestByInternshipAndType)
      .toHaveBeenCalledWith('internship-1', 'type-1');
    const created = context.documents.create.mock.calls[0][0] as ApplicationDocument;
    expect(created).toMatchObject({
      internshipId: 'internship-1', documentTypeId: 'type-1',
      filePath: 'stored/application-documents/generated.pdf', originalFilename: 'passport.PDF',
      status: ApplicationDocumentStatus.PENDING, rejectionReason: null,
      versionNumber: 1, uploadedAt: now, updatedAt: now,
    });
    expect(context.storage.save.mock.invocationCallOrder[0])
      .toBeLessThan(context.documents.findLatestByInternshipAndType.mock.invocationCallOrder[0]);
    expect(context.documents.findLatestByInternshipAndType.mock.invocationCallOrder[0])
      .toBeLessThan(context.documents.create.mock.invocationCallOrder[0]);
  });

  it('replaces the latest version in place and resets it to pending', async () => {
    const existing = new ApplicationDocument(
      'document-existing', 'internship-1', 'type-1', 'old/path.pdf', 'old.pdf',
      ApplicationDocumentStatus.REJECTED, 'rescan', 3,
      new Date('2026-10-01T00:00:00.000Z'), new Date('2026-10-02T00:00:00.000Z'),
    );
    const context = createUseCase({ existing });

    await expect(context.useCase.execute(input)).resolves.toMatchObject({
      id: 'document-existing', status: ApplicationDocumentStatus.PENDING, versionNumber: 4,
    });

    const updated = context.documents.update.mock.calls[0][0] as ApplicationDocument;
    expect(updated).toMatchObject({
      id: 'document-existing', filePath: 'stored/application-documents/generated.pdf',
      originalFilename: 'passport.PDF', status: ApplicationDocumentStatus.PENDING,
      rejectionReason: null, versionNumber: 4, uploadedAt: now, updatedAt: now,
    });
    expect(context.documents.create).not.toHaveBeenCalled();
  });

  it('checks internship ownership, editable status, and document source before saving a file', async () => {
    const wrongOwner = createUseCase({ ownerId: 'student-2' });
    await expect(wrongOwner.useCase.execute(input))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'You do not own this internship record'));
    expect(wrongOwner.documentTypes.findById).not.toHaveBeenCalled();
    expect(wrongOwner.storage.save).not.toHaveBeenCalled();

    for (const status of [
      InternshipStatus.PENDING_COMMISSION,
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.ONGOING,
      InternshipStatus.COMPLETED,
    ]) {
      const frozen = createUseCase({ status });
      await expect(frozen.useCase.execute(input))
        .rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
      expect(frozen.storage.save).not.toHaveBeenCalled();
    }

    const generatedType = createUseCase({ source: DocumentSource.SYSTEM_GENERATED });
    await expect(generatedType.useCase.execute(input))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'System generated documents cannot be manually uploaded'));
    expect(generatedType.storage.save).not.toHaveBeenCalled();
  });

  it('preserves MIME and extension validation errors before storage writes', async () => {
    const wrongMime = createUseCase();
    await expect(wrongMime.useCase.execute({
      ...input, file: { ...input.file, mimetype: 'text/plain' } as UploadedFileInput,
    })).rejects.toMatchObject(new DomainException('FILE_TYPE_NOT_ALLOWED', 'Unsupported file type'));
    expect(wrongMime.storage.save).not.toHaveBeenCalled();

    const wrongExtension = createUseCase();
    await expect(wrongExtension.useCase.execute({
      ...input, file: { ...input.file, originalname: 'passport.docx' } as UploadedFileInput,
    })).rejects.toMatchObject(new DomainException('FILE_TYPE_NOT_ALLOWED', 'Only PDF, JPG, and PNG are allowed'));
    expect(wrongExtension.storage.save).not.toHaveBeenCalled();
  });

  it('preserves the stored-file orphan behavior if persistence fails after the storage write', async () => {
    const context = createUseCase({ failWrite: true });

    await expect(context.useCase.execute(input)).rejects.toThrow('document create failed');

    expect(context.storage.save).toHaveBeenCalledOnce();
    expect(context.documents.create).toHaveBeenCalledOnce();
    expect(context.documents.update).not.toHaveBeenCalled();
  });
});
