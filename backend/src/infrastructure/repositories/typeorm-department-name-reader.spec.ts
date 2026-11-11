import { describe, expect, it, vi } from 'vitest';
import { TypeOrmDepartmentNameReader } from './typeorm-department-name-reader';

describe('TypeOrmDepartmentNameReader', () => {
  it('uses the same id-only lookup and returns the department name without domain mapping', async () => {
    const department = { name: '  Faculty Department  ' };
    const repository = { findOne: vi.fn().mockResolvedValue(department) };
    const reader = new TypeOrmDepartmentNameReader(repository as never);

    await expect(reader.findNameById('department-1')).resolves.toEqual({
      name: '  Faculty Department  ',
    });
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: 'department-1' },
    });
  });

  it('returns null when the requested department does not exist', async () => {
    const repository = { findOne: vi.fn().mockResolvedValue(null) };
    const reader = new TypeOrmDepartmentNameReader(repository as never);

    await expect(reader.findNameById('department-404')).resolves.toBeNull();
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: 'department-404' },
    });
  });
});
