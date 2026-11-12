import { describe, expect, it, vi } from 'vitest';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { CreateDocumentTypeUseCase } from './create-document-type.use-case';

describe('CreateDocumentTypeUseCase', () => {
  it('creates a document type with existing defaults and returns the saved projection', async () => {
    const now = new Date('2026-11-12T10:30:00.000Z');
    const dateProvider = { now: vi.fn(() => now) };
    const repository = {
      create: vi.fn(async (documentType) => documentType),
    };
    const useCase = new CreateDocumentTypeUseCase(repository as never, dateProvider);

    const result = await useCase.execute({
      departmentId: 'department-1',
      name: '  Transcript  ',
      source: DocumentSource.EXTERNAL_UPLOAD,
    });

    expect(repository.create).toHaveBeenCalledOnce();
    const created = repository.create.mock.calls[0][0];
    expect(created).toMatchObject({
      departmentId: 'department-1',
      name: 'Transcript',
      description: null,
      isRequired: false,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf', 'jpg', 'png'],
      maxFileSize: 5,
      templatePath: null,
      createdAt: now,
      updatedAt: now,
    });
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(result).toEqual({
      id: created.id,
      departmentId: 'department-1',
      name: 'Transcript',
      description: null,
      isRequired: false,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf', 'jpg', 'png'],
      maxFileSize: 5,
      templatePath: null,
    });
    expect(dateProvider.now).toHaveBeenCalledOnce();
  });

  it('preserves explicitly supplied optional values', async () => {
    const repository = { create: vi.fn(async (documentType) => documentType) };
    const useCase = new CreateDocumentTypeUseCase(
      repository as never,
      { now: () => new Date('2026-11-12T10:30:00.000Z') },
    );

    const result = await useCase.execute({
      departmentId: 'department-1',
      name: 'Transcript',
      description: 'Required academic record',
      isRequired: true,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf'],
      maxFileSize: 12,
    });

    expect(result).toMatchObject({
      departmentId: 'department-1',
      name: 'Transcript',
      description: 'Required academic record',
      isRequired: true,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf'],
      maxFileSize: 12,
    });
  });
});
