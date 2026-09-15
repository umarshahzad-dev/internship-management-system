import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { GetStudentFileUseCase } from './get-student-file.use-case';

describe('GetStudentFileUseCase', () => {
  const student = {
    id: 'student-1',
    role: UserRole.STUDENT,
    firstName: 'Ayşe',
    lastName: 'Yılmaz',
    studentNumber: '20260001',
    tcKimlik: '10000000146',
    email: 'student@example.com',
    phone: null,
    address: null,
    departmentId: 'department-1',
    department: { name: 'Bilgisayar Mühendisliği' },
  };

  const createUseCase = () => new GetStudentFileUseCase(
    { findOne: vi.fn().mockResolvedValue(student) } as never,
    { find: vi.fn().mockResolvedValue([]) } as never,
    { find: vi.fn().mockResolvedValue([]) } as never,
    { find: vi.fn().mockResolvedValue([]) } as never,
    { findOne: vi.fn().mockResolvedValue(null) } as never,
    { findOne: vi.fn().mockResolvedValue(null) } as never,
    { findOne: vi.fn().mockResolvedValue(null) } as never,
  );

  it('returns the unified student profile for a same-department staff member', async () => {
    const result = await createUseCase().execute('student-1', UserRole.ACADEMIC, 'department-1');

    expect(result.student).toMatchObject({
      id: 'student-1',
      studentNumber: '20260001',
      tcKimlik: '10000000146',
      departmentName: 'Bilgisayar Mühendisliği',
    });
    expect(result.internships).toEqual([]);
  });

  it('rejects cross-department staff access', async () => {
    await expect(createUseCase().execute('student-1', UserRole.ADMINISTRATIVE, 'department-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 } satisfies Partial<DomainException>);
  });
});
