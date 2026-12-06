import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicResourceRepository } from './typeorm-academic-resource.repository';

describe('TypeOrmAcademicResourceRepository', () => {
  it('lists resources for a department in descending creation order', async () => {
    const records = [{ id: 'resource-1' }];
    const resources = { find: vi.fn().mockResolvedValue(records) };
    const repository = new TypeOrmAcademicResourceRepository(resources as never);

    await expect(repository.findByDepartment('department-1')).resolves.toBe(records);
    expect(resources.find).toHaveBeenCalledWith({
      where: { departmentId: 'department-1' },
      order: { createdAt: 'DESC' },
    });
  });

  it('creates the current resource entity from the supplied fields', () => {
    const record = { title: 'Guide.pdf' };
    const resources = { create: vi.fn().mockReturnValue(record) };
    const repository = new TypeOrmAcademicResourceRepository(resources as never);

    expect(repository.create({} as never)).toBe(record);
    expect(resources.create).toHaveBeenCalledWith({});
  });

  it('saves the same entity instance', async () => {
    const record = { id: 'resource-1', filePath: 'resources/guide.pdf' };
    const resources = { save: vi.fn().mockResolvedValue(record) };
    const repository = new TypeOrmAcademicResourceRepository(resources as never);

    await expect(repository.save(record as never)).resolves.toBe(record);
    expect(resources.save).toHaveBeenCalledWith(record);
  });

  it('scopes resource lookup by both id and department', async () => {
    const record = { id: 'resource-1', departmentId: 'department-1' };
    const resources = { findOne: vi.fn().mockResolvedValue(record) };
    const repository = new TypeOrmAcademicResourceRepository(resources as never);

    await expect(repository.findByIdAndDepartment('resource-1', 'department-1'))
      .resolves.toBe(record);
    expect(resources.findOne).toHaveBeenCalledWith({
      where: { id: 'resource-1', departmentId: 'department-1' },
    });
  });

  it('deletes using the same id-only criteria after the scoped lookup', async () => {
    const resources = { delete: vi.fn().mockResolvedValue({ affected: 1 }) };
    const repository = new TypeOrmAcademicResourceRepository(resources as never);

    await expect(repository.deleteById('resource-1')).resolves.toBeUndefined();
    expect(resources.delete).toHaveBeenCalledWith({ id: 'resource-1' });
  });
});
