import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { StudentFileReaderPort } from '../../ports/student-file-reader.port';
import { GetStudentFileUseCase } from './get-student-file.use-case';

describe('GetStudentFileUseCase', () => {
  const student = {
    id: 'student-1',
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

  const createReader = (
    overrides: Partial<StudentFileReaderPort> = {},
  ): StudentFileReaderPort => ({
    findStudent: vi.fn().mockResolvedValue(student),
    findInternships: vi.fn().mockResolvedValue([]),
    findInternshipDetails: vi.fn(),
    ...overrides,
  });

  it('returns the unified student profile for a same-department staff member', async () => {
    const reader = createReader();
    const useCase = new GetStudentFileUseCase(reader);

    const result = await useCase.execute('student-1', UserRole.ACADEMIC, 'department-1');

    expect(result.student).toMatchObject({
      id: 'student-1',
      studentNumber: '20260001',
      tcKimlik: '10000000146',
      departmentName: 'Bilgisayar Mühendisliği',
    });
    expect(result.internships).toEqual([]);
    expect(reader.findInternships).toHaveBeenCalledWith('student-1');
  });

  it('rejects cross-department staff access before loading internships', async () => {
    const reader = createReader();
    const useCase = new GetStudentFileUseCase(reader);

    await expect(useCase.execute('student-1', UserRole.ADMINISTRATIVE, 'department-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(reader.findInternships).not.toHaveBeenCalled();
  });

  it('allows a student to view their own student file', async () => {
    const reader = createReader();
    const useCase = new GetStudentFileUseCase(reader);

    const result = await useCase.execute('student-1', UserRole.STUDENT, 'department-1', 'student-1');

    expect(result.student.id).toBe('student-1');
    expect(reader.findInternships).toHaveBeenCalledWith('student-1');
  });

  it('rejects a student accessing another student file even in the same department', async () => {
    const reader = createReader();
    const useCase = new GetStudentFileUseCase(reader);

    await expect(useCase.execute('student-1', UserRole.STUDENT, 'department-1', 'student-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(useCase.execute('student-1', UserRole.STUDENT, 'department-1'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(reader.findInternships).not.toHaveBeenCalled();
  });

  it('allows admin access across departments and denies unknown roles', async () => {
    const reader = createReader();
    const useCase = new GetStudentFileUseCase(reader);

    const result = await useCase.execute('student-1', UserRole.ADMIN, null, 'admin-1');
    expect(result.student.id).toBe('student-1');

    await expect(useCase.execute('student-1', 'EMPLOYER' as UserRole, 'department-1', 'employer-1'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('preserves the document, status, SGK, evaluation and grade response fields', async () => {
    const startDate = new Date('2026-05-01T00:00:00.000Z');
    const endDate = new Date('2026-06-01T00:00:00.000Z');
    const uploadedAt = new Date('2026-04-15T00:00:00.000Z');
    const changedAt = new Date('2026-04-10T00:00:00.000Z');
    const submittedAt = new Date('2026-06-02T00:00:00.000Z');
    const calculatedAt = new Date('2026-06-03T00:00:00.000Z');
    const reader = createReader({
      findInternships: vi.fn().mockResolvedValue([{
        id: 'internship-1',
        status: InternshipStatus.PENDING_EVALUATION,
        startDate,
        endDate,
        company: { name: 'Example Company' },
      }]),
      findInternshipDetails: vi.fn().mockResolvedValue({
        documents: [{
          id: 'document-1',
          originalFilename: 'application.pdf',
          uploadedAt,
          documentType: { name: 'Başvuru Belgesi' },
        }],
        history: [{
          fromStatus: InternshipStatus.DRAFT,
          toStatus: InternshipStatus.PENDING_EVALUATION,
          reason: 'submitted',
          changedAt,
          changedBy: 'academic-1',
        }],
        sgkStatus: SgkStatus.ACTIVE,
        evaluation: {
          method: EvaluationMethod.DIGITAL,
          employerName: 'Example Employer',
          grades: { attendance: 'A' },
          submittedAt,
        },
        finalGrade: {
          letterGrade: 'AA',
          calculatedAt,
          finalScore: 95,
        },
      }),
    });
    const useCase = new GetStudentFileUseCase(reader);

    const result = await useCase.execute('student-1', UserRole.ACADEMIC, 'department-1');

    expect(result.internships).toEqual([{
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
      startDate,
      endDate,
      companyName: 'Example Company',
      documents: [
        {
          id: 'document-1',
          name: 'Başvuru Belgesi',
          type: 'UPLOAD',
          source: 'uploaded',
          uploadedAt,
          downloadUrl: '/api/v1/internships/internship-1/documents/document-1/download',
        },
        {
          name: 'Staj Başvuru Formu',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: '/api/v1/internships/internship-1/application-form',
        },
        {
          name: 'Zorunlu Staj Belgesi',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: '/api/v1/internships/documents/zorunlu-staj-belgesi?studentId=student-1',
        },
        {
          name: 'Staj Defteri',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: '/api/v1/internships/internship-1/staj-defteri',
        },
        {
          name: 'Sicil Fişi',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: '/api/v1/internships/internship-1/sicil-fisi',
        },
      ],
      statusHistory: [{
        fromStatus: InternshipStatus.DRAFT,
        toStatus: InternshipStatus.PENDING_EVALUATION,
        reason: 'submitted',
        changedAt,
        changedBy: 'academic-1',
      }],
      sgkStatus: SgkStatus.ACTIVE,
      employerEvaluation: {
        method: EvaluationMethod.DIGITAL,
        employerName: 'Example Employer',
        grades: { attendance: 'A' },
        submittedAt,
      },
      finalGrade: {
        result: 'AA',
        notes: null,
        finalizedAt: calculatedAt,
        finalScore: 95,
      },
    }]);
  });
});
