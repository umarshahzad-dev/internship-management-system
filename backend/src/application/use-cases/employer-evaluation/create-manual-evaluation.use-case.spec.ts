import { describe, expect, it, vi } from 'vitest';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { UploadedFileInput } from '../../types/uploaded-file.input';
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
  const uowContext = {
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue(internship),
      update: vi.fn().mockImplementation(async (value) => value),
    },
    employerEvaluations: {
      findActiveByInternship: vi.fn().mockResolvedValue(options.existingEvaluation ?? null),
      create: vi.fn().mockImplementation(async (evaluation) => evaluation),
      supersede: vi.fn().mockResolvedValue(undefined),
    },
    employerTokens: {
      consumeUnusedForInternship: vi.fn().mockResolvedValue(undefined),
    },
    statusHistory: {
      create: vi.fn().mockResolvedValue(undefined),
    },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const fileStorage = {
    save: vi.fn().mockResolvedValue('sicil-fisi/saved-document.pdf'),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new CreateManualEvaluationUseCase(
    unitOfWork,
    fileStorage as never,
    dateProvider as never,
  );

  return { useCase, internship, uowContext, fileStorage, dateProvider };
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
    const { useCase, uowContext, fileStorage } = createUseCase({
      departmentId: 'department-2',
    });

    await expect(useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Example Employer',
      grades,
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(uowContext.internships.findByIdForUpdate).toHaveBeenCalledWith('internship-1');
    expect(uowContext.employerEvaluations.findActiveByInternship).not.toHaveBeenCalled();
    expect(uowContext.employerEvaluations.create).not.toHaveBeenCalled();
    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('stores the scanned PDF, creates the manual evaluation, consumes evaluation tokens, and writes status history', async () => {
    const { useCase, uowContext, fileStorage, dateProvider } = createUseCase();
    const buffer = Buffer.from('%PDF-1.4\npdf fixture');
    const scannedSicilFisi = {
      originalname: 'sicil-fisi.pdf',
      mimetype: 'application/pdf',
      buffer,
    } as UploadedFileInput;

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
    expect(uowContext.employerEvaluations.create).toHaveBeenCalledWith(expect.objectContaining({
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
    expect(uowContext.employerTokens.consumeUnusedForInternship).toHaveBeenCalledWith(
      'internship-1',
      now,
      EmployerTokenType.EVALUATION,
    );
    expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: 'internship-1',
      fromStatus: InternshipStatus.PENDING_EVALUATION,
      toStatus: InternshipStatus.EVALUATION,
      changedBy: 'academic-1',
      changedAt: now,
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
    const { useCase, uowContext, fileStorage } = createUseCase();

    await expect(useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Example Employer',
      grades,
      scannedSicilFisi: {
        originalname: 'sicil-fisi.exe',
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4\nnot an exe'),
      } as UploadedFileInput,
    })).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });

    expect(fileStorage.save).not.toHaveBeenCalled();
    expect(uowContext.employerEvaluations.create).not.toHaveBeenCalled();
  });

  it('accepts valid JPEG scans and rejects spoofed PDF magic bytes', async () => {
    const jpegFixture = createUseCase();
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    const result = await jpegFixture.useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Example Employer',
      grades,
      scannedSicilFisi: {
        originalname: 'sicil-fisi.jpg',
        mimetype: 'image/jpeg',
        buffer: jpegBuffer,
      } as UploadedFileInput,
    });
    expect(result.method).toBe(EvaluationMethod.MANUAL);
    expect(jpegFixture.fileStorage.save).toHaveBeenCalledWith(
      jpegBuffer,
      'sicil-fisi',
      expect.stringMatching(/\.jpg$/),
    );

    const spoofFixture = createUseCase();
    await expect(
      spoofFixture.useCase.execute({
        internshipId: 'internship-1',
        academicId: 'academic-1',
        academicDepartmentId: 'department-1',
        employerName: 'Example Employer',
        grades,
        scannedSicilFisi: {
          originalname: 'sicil-fisi.pdf',
          mimetype: 'application/pdf',
          buffer: Buffer.from('not-a-pdf'),
        } as UploadedFileInput,
      }),
    ).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(spoofFixture.fileStorage.save).not.toHaveBeenCalled();
  });

  it('transitions PENDING_EVALUATION -> EVALUATION, deletes uploaded scan on persistence error, and supports D8 override', async () => {
    const context = createUseCase();
    await context.useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'Boss',
      grades,
    });
    expect(context.internship.status).toBe(InternshipStatus.EVALUATION);
    expect(context.uowContext.internships.update).toHaveBeenCalledWith(context.internship);

    const failing = createUseCase();
    failing.uowContext.employerEvaluations.create.mockRejectedValue(new Error('db down'));
    await expect(
      failing.useCase.execute({
        internshipId: 'internship-1',
        academicId: 'academic-1',
        academicDepartmentId: 'department-1',
        employerName: 'Boss',
        grades,
        scannedSicilFisi: {
          originalname: 'scan.pdf',
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4\nok'),
        } as UploadedFileInput,
      }),
    ).rejects.toThrow('db down');
    expect(failing.fileStorage.delete).toHaveBeenCalledWith('sicil-fisi/saved-document.pdf');

    const withExisting = createUseCase({
      existingEvaluation: {
        id: 'eval-prev',
        scannedSicilFisiPath: 'sicil-fisi/old.pdf',
      },
    });
    withExisting.internship.recordEmployerEvaluation(now, false);
    await expect(
      withExisting.useCase.execute({
        internshipId: 'internship-1',
        academicId: 'academic-1',
        academicDepartmentId: 'department-1',
        employerName: 'New Boss',
        grades,
        overrideReason: 'too short',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const overrideResult = await withExisting.useCase.execute({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'department-1',
      employerName: 'New Boss',
      grades,
      overrideReason: 'Valid commission override justification.',
    });
    expect(withExisting.uowContext.employerEvaluations.supersede).toHaveBeenCalledWith(
      'eval-prev',
      'academic-1',
      'Valid commission override justification.',
      now,
    );
    expect(overrideResult.method).toBe(EvaluationMethod.MANUAL_OVERRIDE);
  });
});
