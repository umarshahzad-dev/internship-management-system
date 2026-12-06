import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../domain/value-objects/role.vo';
import { TypeOrmAcademicStudentHistoryRepository } from './typeorm-academic-student-history.repository';

describe('TypeOrmAcademicStudentHistoryRepository', () => {
  it('filters the student by id, department, and role', async () => {
    const student = { id: 'student-1', departmentId: 'department-1', role: UserRole.STUDENT };
    const users = { findOne: vi.fn().mockResolvedValue(student) };
    const internships = { find: vi.fn() };
    const repository = new TypeOrmAcademicStudentHistoryRepository(users as never, internships as never);

    await expect(repository.findStudent('student-1', 'department-1', UserRole.STUDENT))
      .resolves.toBe(student);
    expect(users.findOne).toHaveBeenCalledWith({
      where: { id: 'student-1', departmentId: 'department-1', role: UserRole.STUDENT },
    });
  });

  it('loads company relations and sorts internships newest first', async () => {
    const results = [{ id: 'internship-1', company: { name: 'Example' } }];
    const users = { findOne: vi.fn() };
    const internships = { find: vi.fn().mockResolvedValue(results) };
    const repository = new TypeOrmAcademicStudentHistoryRepository(users as never, internships as never);

    await expect(repository.findInternships('student-1')).resolves.toBe(results);
    expect(internships.find).toHaveBeenCalledWith({
      where: { studentId: 'student-1' },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  });
});
