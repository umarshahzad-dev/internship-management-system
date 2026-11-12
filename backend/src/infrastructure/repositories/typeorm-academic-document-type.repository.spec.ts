import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicDocumentTypeRepository } from './typeorm-academic-document-type.repository';
import { DocumentSource } from '../../domain/enums/document-source.enum';

describe('TypeOrmAcademicDocumentTypeRepository', () => {
  it('preserves department filtering and display-order/name ordering', async () => {
    const rows = [{ id: 'type-1' }];
    const documentTypes = { find: vi.fn().mockResolvedValue(rows) };
    const repository = new TypeOrmAcademicDocumentTypeRepository(documentTypes as never);

    await expect(repository.findByDepartment('department-1')).resolves.toBe(rows);
    expect(documentTypes.find).toHaveBeenCalledWith({
      where: { departmentId: 'department-1' },
      order: { displayOrder: 'ASC', name: 'ASC' },
    });
  });

  it('preserves create/save delegation and returns the saved entity', async () => {
    const record = {
      departmentId: 'department-1',
      name: 'Consent Form',
      description: null,
      source: DocumentSource.EXTERNAL_UPLOAD,
      allowedFileTypes: ['pdf'],
      maxFileSize: 5,
      isRequired: true,
      displayOrder: 1,
    };
    const entity = { id: 'type-1', ...record };
    const saved = { ...entity, createdAt: new Date('2026-01-01T00:00:00.000Z') };
    const documentTypes = {
      create: vi.fn().mockReturnValue(entity),
      save: vi.fn().mockResolvedValue(saved),
    };
    const repository = new TypeOrmAcademicDocumentTypeRepository(documentTypes as never);

    const created = repository.create(record);
    await expect(repository.save(created)).resolves.toBe(saved);

    expect(documentTypes.create).toHaveBeenCalledWith(record);
    expect(documentTypes.save).toHaveBeenCalledWith(entity);
  });

  it('preserves the department-scoped lookup and id-only delete query', async () => {
    const entity = { id: 'type-1', departmentId: 'department-1' };
    const documentTypes = {
      findOne: vi.fn().mockResolvedValue(entity),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    const repository = new TypeOrmAcademicDocumentTypeRepository(documentTypes as never);

    await expect(repository.findByIdAndDepartment('type-1', 'department-1')).resolves.toBe(entity);
    await repository.deleteById('type-1');

    expect(documentTypes.findOne).toHaveBeenCalledWith({
      where: { id: 'type-1', departmentId: 'department-1' },
    });
    expect(documentTypes.delete).toHaveBeenCalledWith({ id: 'type-1' });
  });
});
