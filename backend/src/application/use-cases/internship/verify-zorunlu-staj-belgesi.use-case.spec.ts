import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { VerifyZorunluStajBelgesiUseCase } from './verify-zorunlu-staj-belgesi.use-case';

const student = (overrides: Record<string, unknown> = {}) => ({
  id: 'student-1',
  role: { getValue: () => 'STUDENT' },
  departmentId: 'department-1',
  firstName: 'Ayşe Nur',
  lastName: 'Yılmaz',
  studentNumber: '20260001',
  ...overrides,
});

function createUseCase(foundStudent = student(), foundDepartment = { name: 'Bilgisayar Mühendisliği', facultyName: 'Mühendislik ve Doğa Bilimleri Fakültesi' }) {
  const users = { findById: vi.fn().mockResolvedValue(foundStudent) };
  const departments = { findById: vi.fn().mockResolvedValue(foundDepartment) };
  return {
    useCase: new VerifyZorunluStajBelgesiUseCase(users as never, departments as never),
    users,
    departments,
  };
}

describe('VerifyZorunluStajBelgesiUseCase', () => {
  it('returns the existing masked public verification projection for a student', async () => {
    const context = createUseCase();

    await expect(context.useCase.execute('student-1')).resolves.toEqual({
      studentId: 'student-1',
      studentName: 'A*** N** Y*****',
      studentNumber: '20260001',
      department: 'Bilgisayar Mühendisliği',
      departmentId: 'department-1',
      university: 'Konya Teknik Üniversitesi',
      universityName: 'Konya Teknik Üniversitesi',
      faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi',
      isValid: true,
    });
    expect(context.users.findById).toHaveBeenCalledWith('student-1');
    expect(context.departments.findById).toHaveBeenCalledWith('department-1');
  });

  it('uses the existing fallback department and faculty labels when no department is assigned', async () => {
    const context = createUseCase(student({ departmentId: null }), null);

    await expect(context.useCase.execute('student-1')).resolves.toMatchObject({
      department: 'Mühendislik Bölümü',
      departmentId: null,
      faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi',
      isValid: true,
    });
    expect(context.departments.findById).not.toHaveBeenCalled();
  });

  it.each([
    [null, 'Student record not found'],
    [student({ role: { getValue: () => 'ACADEMIC' } }), 'Student record not found'],
  ])('returns the current not-found response for a missing or non-student record', async (found, message) => {
    const context = createUseCase(found as never);

    await expect(context.useCase.execute('student-1'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', message, 404));
    expect(context.departments.findById).not.toHaveBeenCalled();
  });
});
