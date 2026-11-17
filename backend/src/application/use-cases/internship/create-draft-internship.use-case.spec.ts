import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { CreateDraftInternshipUseCase } from './create-draft-internship.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');
const input = {
  studentId: 'student-1',
  departmentId: 'department-1',
  companyId: 'company-1',
  startDate: new Date('2026-09-01T00:00:00.000Z'),
  endDate: new Date('2026-09-15T00:00:00.000Z'),
};

function createUseCase(activeInternships: unknown[] = []) {
  const internshipRepository = {
    findActiveByStudent: vi.fn().mockResolvedValue(activeInternships),
    create: vi.fn(async (internship: Internship) => internship),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };

  return {
    useCase: new CreateDraftInternshipUseCase(
      internshipRepository as never,
      dateProvider as never,
    ),
    internshipRepository,
    dateProvider,
  };
}

describe('CreateDraftInternshipUseCase', () => {
  it('creates and returns a DRAFT internship using the current clock', async () => {
    const { useCase, internshipRepository, dateProvider } = createUseCase();

    const result = await useCase.execute(input);

    expect(internshipRepository.findActiveByStudent).toHaveBeenCalledWith(input.studentId);
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(internshipRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      studentId: input.studentId,
      departmentId: input.departmentId,
      companyId: input.companyId,
      status: InternshipStatus.DRAFT,
      startDate: input.startDate,
      endDate: input.endDate,
      locked: false,
      createdAt: now,
      updatedAt: now,
    }));
    expect(result).toEqual({
      id: expect.any(String),
      studentId: input.studentId,
      departmentId: input.departmentId,
      companyId: input.companyId,
      status: InternshipStatus.DRAFT,
      startDate: '2026-09-01',
      endDate: '2026-09-15',
      locked: false,
    });
  });

  it('rejects an existing active internship before checking dates or writing', async () => {
    const { useCase, internshipRepository, dateProvider } = createUseCase([{}]);

    await expect(useCase.execute(input)).rejects.toMatchObject({
      code: 'DUPLICATE_APPLICATION',
      statusCode: 409,
    });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.create).not.toHaveBeenCalled();
  });

  it('rejects an end date that is not after the start date before clock lookup or writing', async () => {
    const { useCase, internshipRepository, dateProvider } = createUseCase();

    await expect(useCase.execute({ ...input, endDate: input.startDate })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
      statusCode: 400,
    });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.create).not.toHaveBeenCalled();
  });
});
