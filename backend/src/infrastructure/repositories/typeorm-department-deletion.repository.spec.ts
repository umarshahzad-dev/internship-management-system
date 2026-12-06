import { describe, expect, it, vi } from 'vitest';
import { DepartmentEntity } from '../database/entities/department.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { UserEntity } from '../database/entities/user.entity';
import { TypeOrmDepartmentDeletionRepository } from './typeorm-department-deletion.repository';

describe('TypeOrmDepartmentDeletionRepository', () => {
  it('uses the existing TypeORM lookup, count filters and delete operation', async () => {
    const departmentRepository = {
      findOne: vi.fn().mockResolvedValue({ id: 'department-1' }),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    const userRepository = { count: vi.fn().mockResolvedValue(0) };
    const internshipRepository = { count: vi.fn().mockResolvedValue(0) };
    const adapter = new TypeOrmDepartmentDeletionRepository(
      departmentRepository as any,
      userRepository as any,
      internshipRepository as any,
    );

    await expect(adapter.departmentExists('department-1')).resolves.toBe(true);
    await expect(adapter.countUsers('department-1')).resolves.toBe(0);
    await expect(adapter.countInternships('department-1')).resolves.toBe(0);
    await adapter.delete('department-1');

    expect(departmentRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'department-1' },
    });
    expect(userRepository.count).toHaveBeenCalledWith({
      where: { departmentId: 'department-1' },
    });
    expect(internshipRepository.count).toHaveBeenCalledWith({
      where: { departmentId: 'department-1' },
    });
    expect(departmentRepository.delete).toHaveBeenCalledWith('department-1');
  });
});
