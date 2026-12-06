import { describe, expect, it, vi } from 'vitest';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { ListDocumentTypesUseCase } from './list-document-types.use-case';

const documentType = (overrides: Record<string, unknown> = {}) => ({
  id: 'type-1', departmentId: 'department-1', name: 'Passport', description: null,
  isRequired: true, source: DocumentSource.EXTERNAL_UPLOAD,
  allowedFileTypes: ['pdf', 'png'], maxFileSize: 5_000_000, templatePath: null,
  ...overrides,
});

describe('ListDocumentTypesUseCase', () => {
  it('uses department-scoped lookup and preserves the existing response projection', async () => {
    const repository = {
      findByDepartment: vi.fn().mockResolvedValue([documentType()]),
      findAll: vi.fn(),
    };
    const useCase = new ListDocumentTypesUseCase(repository as never);

    await expect(useCase.execute('department-1')).resolves.toEqual([{
      id: 'type-1', departmentId: 'department-1', name: 'Passport', description: null,
      isRequired: true, source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf', 'png'], maxFileSize: 5_000_000, templatePath: null,
    }]);
    expect(repository.findByDepartment).toHaveBeenCalledWith('department-1');
    expect(repository.findAll).not.toHaveBeenCalled();
  });

  it('uses the global lookup when departmentId is omitted or empty', async () => {
    const repository = {
      findByDepartment: vi.fn(),
      findAll: vi.fn().mockResolvedValue([documentType({ departmentId: 'department-2' })]),
    };
    const useCase = new ListDocumentTypesUseCase(repository as never);

    await expect(useCase.execute()).resolves.toHaveLength(1);
    await expect(useCase.execute('')).resolves.toMatchObject([{ departmentId: 'department-2' }]);
    expect(repository.findAll).toHaveBeenCalledTimes(2);
    expect(repository.findByDepartment).not.toHaveBeenCalled();
  });
});
