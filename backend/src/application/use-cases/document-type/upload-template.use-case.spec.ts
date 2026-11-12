import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DocumentType } from '../../../domain/entities/document-type.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { UploadTemplateUseCase } from './upload-template.use-case';

const existingDocumentType = () => new DocumentType(
  'type-1', 'department-1', 'Transcript', 'Description', true,
  DocumentSource.EXTERNAL_UPLOAD, ['pdf', 'png'], 5, 'templates/old.pdf',
  new Date('2026-01-01T00:00:00.000Z'), new Date('2026-02-01T00:00:00.000Z'), 7,
);

const pdfFile = (overrides: Partial<Express.Multer.File> = {}) => ({
  fieldname: 'file',
  originalname: 'template.PDF',
  encoding: '7bit',
  mimetype: 'application/pdf',
  buffer: Buffer.from('pdf-bytes'),
  size: 9,
  ...overrides,
}) as Express.Multer.File;

describe('UploadTemplateUseCase', () => {
  it('validates type and upload, stores the file, then updates and returns its path', async () => {
    const existing = existingDocumentType();
    const now = new Date('2026-11-12T10:30:00.000Z');
    const order: string[] = [];
    const repository = {
      findById: vi.fn(async () => { order.push('find'); return existing; }),
      update: vi.fn(async (documentType: DocumentType) => { order.push('update'); return documentType; }),
    };
    const fileStorage = {
      save: vi.fn(async (_buffer: Buffer, _directory: string, filename: string) => {
        order.push('save');
        return `stored/templates/${filename}`;
      }),
    };
    const dateProvider = { now: vi.fn(() => { order.push('now'); return now; }) };

    const result = await new UploadTemplateUseCase(
      repository as never,
      fileStorage as never,
      dateProvider,
    ).execute('type-1', pdfFile());

    expect(result.templatePath).toMatch(/^stored\/templates\/[0-9a-f-]{36}\.pdf$/i);
    expect(fileStorage.save).toHaveBeenCalledWith(
      Buffer.from('pdf-bytes'),
      'templates',
      expect.stringMatching(/^[0-9a-f-]{36}\.pdf$/i),
    );
    expect(repository.update).toHaveBeenCalledOnce();
    expect(repository.update.mock.calls[0][0]).toMatchObject({
      id: 'type-1',
      departmentId: 'department-1',
      name: 'Transcript',
      description: 'Description',
      isRequired: true,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf', 'png'],
      maxFileSize: 5,
      templatePath: result.templatePath,
      createdAt: existing.createdAt,
      updatedAt: now,
      displayOrder: 0,
    });
    expect(order).toEqual(['find', 'save', 'now', 'update']);
  });

  it('preserves not-found behavior without saving a file', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const fileStorage = { save: vi.fn() };

    await expect(new UploadTemplateUseCase(
      repository as never,
      fileStorage as never,
      { now: vi.fn() },
    ).execute('missing', pdfFile())).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'Document type not found', 404),
    );
    expect(fileStorage.save).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('preserves MIME validation before storage', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(existingDocumentType()), update: vi.fn() };
    const fileStorage = { save: vi.fn() };

    await expect(new UploadTemplateUseCase(
      repository as never,
      fileStorage as never,
      { now: vi.fn() },
    ).execute('type-1', pdfFile({ mimetype: 'text/plain' }))).rejects.toMatchObject(
      new DomainException('FILE_TYPE_NOT_ALLOWED', 'Unsupported file type', 400),
    );
    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('preserves allowed-extension validation after MIME validation', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(existingDocumentType()), update: vi.fn() };
    const fileStorage = { save: vi.fn() };

    await expect(new UploadTemplateUseCase(
      repository as never,
      fileStorage as never,
      { now: vi.fn() },
    ).execute('type-1', pdfFile({ originalname: 'template.docx' }))).rejects.toMatchObject(
      new DomainException('FILE_TYPE_NOT_ALLOWED', 'File type .docx is not allowed', 415),
    );
    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('preserves a saved file when the following repository update fails', async () => {
    const updateError = new Error('database unavailable');
    const repository = {
      findById: vi.fn().mockResolvedValue(existingDocumentType()),
      update: vi.fn().mockRejectedValue(updateError),
    };
    const fileStorage = { save: vi.fn().mockResolvedValue('stored/templates/file.pdf') };

    await expect(new UploadTemplateUseCase(
      repository as never,
      fileStorage as never,
      { now: () => new Date('2026-11-12T10:30:00.000Z') },
    ).execute('type-1', pdfFile())).rejects.toBe(updateError);
    expect(fileStorage.save).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledOnce();
  });
});
