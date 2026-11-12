import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DocumentType } from '../../../domain/entities/document-type.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { UpdateDocumentTypeUseCase } from './update-document-type.use-case';

const existingDocumentType = () => new DocumentType(
  'type-1',
  'department-1',
  'Transcript',
  'Current description',
  true,
  DocumentSource.EXTERNAL_UPLOAD,
  ['pdf', 'png'],
  5,
  'templates/current.pdf',
  new Date('2026-01-01T00:00:00.000Z'),
  new Date('2026-02-01T00:00:00.000Z'),
  7,
);

describe('UpdateDocumentTypeUseCase', () => {
  it('preserves unspecified fields and projects the saved record', async () => {
    const existing = existingDocumentType();
    const now = new Date('2026-11-12T10:30:00.000Z');
    const dateProvider = { now: vi.fn(() => now) };
    const repository = {
      findById: vi.fn().mockResolvedValue(existing),
      update: vi.fn(async (documentType: DocumentType) => documentType),
    };

    const result = await new UpdateDocumentTypeUseCase(repository as never, dateProvider).execute({
      documentTypeId: 'type-1',
      departmentId: 'department-1',
      name: 'Updated transcript',
    });

    expect(repository.findById).toHaveBeenCalledWith('type-1');
    expect(repository.update).toHaveBeenCalledOnce();
    const updated = repository.update.mock.calls[0][0];
    expect(updated).toMatchObject({
      id: 'type-1',
      departmentId: 'department-1',
      name: 'Updated transcript',
      description: 'Current description',
      isRequired: true,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf', 'png'],
      maxFileSize: 5,
      templatePath: 'templates/current.pdf',
      createdAt: existing.createdAt,
      updatedAt: now,
      displayOrder: 0,
    });
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(result).toEqual({
      id: 'type-1',
      departmentId: 'department-1',
      name: 'Updated transcript',
      description: 'Current description',
      isRequired: true,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf', 'png'],
      maxFileSize: 5,
      templatePath: 'templates/current.pdf',
    });
  });

  it('preserves explicit null, false, and supplied configuration values', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(existingDocumentType()),
      update: vi.fn(async (documentType: DocumentType) => documentType),
    };

    const result = await new UpdateDocumentTypeUseCase(repository as never, {
      now: () => new Date('2026-11-12T10:30:00.000Z'),
    }).execute({
      documentTypeId: 'type-1',
      departmentId: 'department-1',
      description: null,
      isRequired: false,
      allowedFileTypes: ['docx'],
      maxFileSize: 12,
    });

    expect(result).toMatchObject({
      description: null,
      isRequired: false,
      allowedFileTypes: ['docx'],
      maxFileSize: 12,
    });
  });

  it('preserves not-found behavior and performs no update', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const dateProvider = { now: vi.fn() };

    await expect(new UpdateDocumentTypeUseCase(repository as never, dateProvider).execute({
      documentTypeId: 'missing',
      departmentId: 'department-1',
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Document type not found', 404));
    expect(repository.update).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });

  it('preserves the department ownership check and performs no update', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(existingDocumentType()),
      update: vi.fn(),
    };
    const dateProvider = { now: vi.fn() };

    await expect(new UpdateDocumentTypeUseCase(repository as never, dateProvider).execute({
      documentTypeId: 'type-1',
      departmentId: 'department-2',
    })).rejects.toMatchObject(new DomainException(
      'FORBIDDEN',
      'Cannot update a document type from another department',
      403,
    ));
    expect(repository.update).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });
});
