import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { GetFinalGradeUseCase } from './get-final-grade.use-case';

const internship = (overrides: Record<string, unknown> = {}) => ({
  id: 'internship-1',
  studentId: 'student-1',
  departmentId: 'department-1',
  status: InternshipStatus.GRADED,
  ...overrides,
});

const grade = () => ({
  id: 'grade-1',
  internshipId: 'internship-1',
  employerScore: 80,
  academicScore: 90,
  finalScore: 86,
  letterGrade: 'BA',
  calculatedAt: new Date('2026-06-01T12:00:00.000Z'),
});

function createUseCase(foundInternship = internship(), foundGrade = grade()) {
  const internships = { findById: vi.fn().mockResolvedValue(foundInternship) };
  const grades = { findByInternship: vi.fn().mockResolvedValue(foundGrade) };
  return {
    useCase: new GetFinalGradeUseCase(grades as never, internships as never),
    internships,
    grades,
  };
}

describe('GetFinalGradeUseCase', () => {
  it('allows the owning student after grading and maps the existing result', async () => {
    const { useCase, internships, grades } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'student-1',
      currentUserRole: 'STUDENT',
      currentUserDepartmentId: null,
    })).resolves.toEqual({
      id: 'grade-1', internshipId: 'internship-1', employerScore: 80,
      academicScore: 90, finalScore: 86, letterGrade: 'BA',
      calculatedAt: '2026-06-01T12:00:00.000Z',
    });
    expect(internships.findById).toHaveBeenCalledWith('internship-1');
    expect(grades.findByInternship).toHaveBeenCalledWith('internship-1');
  });

  it('allows the owning student when status is completed', async () => {
    const { useCase } = createUseCase(internship({ status: InternshipStatus.COMPLETED }));

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).resolves.toMatchObject({ id: 'grade-1' });
  });

  it('denies a different student before reading the grade', async () => {
    const { useCase, grades } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: 'student-2',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', 'Only owner can view final grade', 403));
    expect(grades.findByInternship).not.toHaveBeenCalled();
  });

  it('denies the owning student before grading', async () => {
    const { useCase, grades } = createUseCase(internship({ status: InternshipStatus.PENDING_EVALUATION }));

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', 'Final grades are available after grading', 403));
    expect(grades.findByInternship).not.toHaveBeenCalled();
  });

  it('allows academic staff only for the matching department', async () => {
    const { useCase } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: 'academic-1',
      currentUserRole: 'ACADEMIC', currentUserDepartmentId: 'department-1',
    })).resolves.toMatchObject({ id: 'grade-1' });
  });

  it('denies academic staff without matching department scope', async () => {
    const { useCase, grades } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: 'academic-1',
      currentUserRole: 'ACADEMIC', currentUserDepartmentId: 'department-2',
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', 'Academic cannot view other departments', 403));
    expect(grades.findByInternship).not.toHaveBeenCalled();
  });

  it('denies administrators', async () => {
    const { useCase, grades } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1', currentUserId: 'admin-1',
      currentUserRole: 'ADMIN', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('FORBIDDEN', 'Admin cannot view final grade', 403));
    expect(grades.findByInternship).not.toHaveBeenCalled();
  });

  it('reports missing internship or grade with existing not-found errors', async () => {
    const missingInternship = createUseCase(null as never);
    await expect(missingInternship.useCase.execute({
      internshipId: 'missing', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found', 404));
    expect(missingInternship.grades.findByInternship).not.toHaveBeenCalled();

    const missingGrade = createUseCase();
    missingGrade.grades.findByInternship.mockResolvedValue(null);
    await expect(missingGrade.useCase.execute({
      internshipId: 'internship-1', currentUserId: 'student-1',
      currentUserRole: 'STUDENT', currentUserDepartmentId: null,
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Final grade not found', 404));
  });
});
