import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { GetEmployerEvaluationUseCase } from './get-employer-evaluation.use-case';

const submittedAt = new Date('2026-08-01T10:00:00.000Z');
const updatedAt = new Date('2026-08-02T12:30:00.000Z');

function createUseCase(options: {
  studentId?: string;
  departmentId?: string;
  status?: InternshipStatus;
  employerLogsApprovedAt?: Date | null;
} = {}) {
  const internship = {
    id: 'internship-1',
    studentId: options.studentId ?? 'student-1',
    departmentId: options.departmentId ?? 'department-1',
    status: options.status ?? InternshipStatus.GRADED,
    employerLogsApprovedAt: options.employerLogsApprovedAt ?? null,
  };
  const evaluation = {
    id: 'evaluation-1',
    internshipId: 'internship-1',
    method: EvaluationMethod.DIGITAL,
    employerName: 'Example Employer',
    enteredBy: null,
    grades: { attendance: { letter: 'A', score: 5 } },
    comments: null,
    scannedSicilFisiPath: null,
    submittedAt,
    updatedAt,
  };
  const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
  const employerEvaluationRepository = {
    findByInternship: vi.fn().mockResolvedValue(evaluation),
  };
  const useCase = new GetEmployerEvaluationUseCase(
    employerEvaluationRepository as never,
    internshipRepository as never,
  );

  return { useCase, internshipRepository, employerEvaluationRepository };
}

describe('GetEmployerEvaluationUseCase', () => {
  it('returns mapped evaluation data to the owner after grading', async () => {
    const approvedAt = new Date('2026-07-31T08:00:00.000Z');
    const { useCase, employerEvaluationRepository } = createUseCase({
      status: InternshipStatus.GRADED,
      employerLogsApprovedAt: approvedAt,
    });

    await expect(useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'student-1',
      currentUserRole: 'STUDENT',
      currentUserDepartmentId: null,
    })).resolves.toEqual({
      id: 'evaluation-1',
      internshipId: 'internship-1',
      method: EvaluationMethod.DIGITAL,
      employerName: 'Example Employer',
      enteredBy: null,
      grades: { attendance: { letter: 'A', score: 5 } },
      comments: null,
      scannedSicilFisiPath: null,
      submittedAt: submittedAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      employerLogsApprovedAt: approvedAt.toISOString(),
    });
    expect(employerEvaluationRepository.findByInternship).toHaveBeenCalledWith('internship-1');
  });

  it.each([InternshipStatus.GRADED, InternshipStatus.COMPLETED])(
    'allows the owner to read evaluation in %s status',
    async (status) => {
      const { useCase } = createUseCase({ status });

      await expect(useCase.execute({
        internshipId: 'internship-1',
        currentUserId: 'student-1',
        currentUserRole: 'STUDENT',
        currentUserDepartmentId: null,
      })).resolves.toMatchObject({ id: 'evaluation-1' });
    },
  );

  it('denies a non-owner or an ungraded student request before loading the evaluation', async () => {
    const notOwner = createUseCase({ status: InternshipStatus.GRADED });
    await expect(notOwner.useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'student-2',
      currentUserRole: 'STUDENT',
      currentUserDepartmentId: null,
    })).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
    expect(notOwner.employerEvaluationRepository.findByInternship).not.toHaveBeenCalled();

    const notYetGraded = createUseCase({ status: InternshipStatus.PENDING_EVALUATION });
    await expect(notYetGraded.useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'student-1',
      currentUserRole: 'STUDENT',
      currentUserDepartmentId: null,
    })).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
    expect(notYetGraded.employerEvaluationRepository.findByInternship).not.toHaveBeenCalled();
  });

  it('allows same-department academics and denies other departments or roles', async () => {
    const academic = createUseCase({ departmentId: 'department-1' });
    await expect(academic.useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'academic-1',
      currentUserRole: 'ACADEMIC',
      currentUserDepartmentId: 'department-1',
    })).resolves.toMatchObject({ id: 'evaluation-1' });

    const otherDepartment = createUseCase({ departmentId: 'department-2' });
    await expect(otherDepartment.useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'academic-1',
      currentUserRole: 'ACADEMIC',
      currentUserDepartmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
    expect(otherDepartment.employerEvaluationRepository.findByInternship).not.toHaveBeenCalled();

    const admin = createUseCase();
    await expect(admin.useCase.execute({
      internshipId: 'internship-1',
      currentUserId: 'admin-1',
      currentUserRole: 'ADMIN',
      currentUserDepartmentId: null,
    })).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
    expect(admin.employerEvaluationRepository.findByInternship).not.toHaveBeenCalled();
  });
});
