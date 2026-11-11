import { describe, expect, it, vi } from 'vitest';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { CreateManualEvaluationUseCase } from './create-manual-evaluation.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createInternship(departmentId = 'department-1') {
  return new Internship(
    'internship-1',
    departmentId,
    'student-1',
    'company-1',
    InternshipStatus.PENDING_EVALUATION,
    new Date('2026-02-01T00:00:00.000Z'),
    new Date('2026-02-15T00:00:00.000Z'),
    {},
    false,
    null,
    null,
    now,
    now,
  );
}

function createUseCase(options: { departmentId?: string; existingEvaluation?: unknown } = {}) {
  const internship = createInternship(options.departmentId);
  const evaluationRepository = {
    findByInternship: vi.fn().mockResolvedValue(options.existingEvaluation ?? null),
    create: vi.fn().mockImplementation(async (evaluation) => evaluation),
  };
  const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
  const fileStorage = { save: vi.fn().mockResolvedValue('sicil-fisi/saved-document.pdf') };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new CreateManualEvaluationUseCase(
    evaluationRepository as never,
    internshipRepository as never,
    fileStorage as never,
    dateProvider as never,
  );

  return { useCase, internship, evaluationRepository, internshipRepository, fileStorage, dateProvider };
}

const grades = {
  attendance: 'A',
  effort: 'B',
  timeliness: 'C',
  conduct: 'D',
  teamwork: 'E',
  ethics: 'A',
  self_improvement: 'B',
};

describe('CreateManualEvaluationUseCase', () => {
  it('rejects a cross-department evaluation before storage or evaluation writes', async () => {
    const { useCase, internshipRepository, evaluationRepository, fileStorage } = createUseCase({
      departmentId: 'department-2',
    });

    await expect(useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Example Employer',
      grades,
    })).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });

    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(evaluationRepository.findByInternship).not.toHaveBeenCalled();
    expect(evaluationRepository.create).not.toHaveBeenCalled();
    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('stores the scanned PDF and creates the existing manual evaluation result', async () => {
    const { useCase, evaluationRepository, fileStorage, dateProvider } = createUseCase();
    const buffer = Buffer.from('pdf fixture');
    const scannedSicilFisi = {
      originalname: 'sicil-fisi.pdf',
      mimetype: 'application/pdf',
      buffer,
    } as Express.Multer.File;

    const result = await useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Example Employer',
      grades,
      comments: 'Manual review',
      scannedSicilFisi,
    });

    expect(fileStorage.save).toHaveBeenCalledWith(buffer, 'sicil-fisi', expect.stringMatching(/\.pdf$/));
    expect(evaluationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: 'internship-1',
      method: EvaluationMethod.MANUAL,
      employerName: 'Example Employer',
      enteredBy: 'academic-1',
      comments: 'Manual review',
      scannedSicilFisiPath: 'sicil-fisi/saved-document.pdf',
      submittedAt: now,
      grades: {
        attendance: { letter: 'A', score: 5 },
        effort: { letter: 'B', score: 4 },
        timeliness: { letter: 'C', score: 3 },
        conduct: { letter: 'D', score: 2 },
        teamwork: { letter: 'E', score: 1 },
        ethics: { letter: 'A', score: 5 },
        self_improvement: { letter: 'B', score: 4 },
      },
    }));
    expect(result).toMatchObject({
      id: expect.any(String),
      internshipId: 'internship-1',
      method: EvaluationMethod.MANUAL,
      submittedAt: now.toISOString(),
    });
    expect(dateProvider.now).toHaveBeenCalledOnce();
  });

  it('rejects a disallowed file extension before saving the file', async () => {
    const { useCase, evaluationRepository, fileStorage } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Example Employer',
      grades,
      scannedSicilFisi: {
        originalname: 'sicil-fisi.exe',
        mimetype: 'application/pdf',
        buffer: Buffer.from('not a pdf'),
      } as Express.Multer.File,
    })).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED', statusCode: 415 });

    expect(fileStorage.save).not.toHaveBeenCalled();
    expect(evaluationRepository.create).not.toHaveBeenCalled();
  });
});
