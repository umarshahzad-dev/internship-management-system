import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentAnnouncementRepository } from './typeorm-student-announcement.repository';

describe('TypeOrmStudentAnnouncementRepository', () => {
  it('reads the student department with the existing lookup', async () => {
    const users = { findOne: vi.fn().mockResolvedValue({ departmentId: 'department-1' }) };
    const announcements = { find: vi.fn() };
    const repository = new TypeOrmStudentAnnouncementRepository(users as never, announcements as never);

    await expect(repository.findDepartmentIdForStudent('student-1')).resolves.toBe('department-1');
    expect(users.findOne).toHaveBeenCalledWith({ where: { id: 'student-1' } });
  });

  it('returns global and department announcements newest first', async () => {
    const results = [{ id: 'announcement-1' }];
    const announcements = { find: vi.fn().mockResolvedValue(results) };
    const repository = new TypeOrmStudentAnnouncementRepository({} as never, announcements as never);

    await expect(repository.findActiveForDepartment('department-1')).resolves.toBe(results);
    const departmentQuery = announcements.find.mock.calls[0][0];
    expect(departmentQuery.where[0]).toEqual({ isActive: true, departmentId: 'department-1' });
    expect(departmentQuery.where[1].isActive).toBe(true);
    expect(departmentQuery.where[1].departmentId).toBeDefined();
    expect(departmentQuery.order).toEqual({ createdAt: 'DESC' });

    await repository.findActiveForDepartment(null);
    const globalQuery = announcements.find.mock.calls[1][0];
    expect(globalQuery.where).toHaveLength(1);
    expect(globalQuery.where[0].isActive).toBe(true);
    expect(globalQuery.where[0].departmentId).toBeDefined();
  });
});
