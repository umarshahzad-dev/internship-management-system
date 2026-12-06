import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { FinalizeInternshipUseCase } from './finalize-internship.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createInternship(status: InternshipStatus, departmentId = 'department-1') {
  return new Internship(
    'internship-1',
    departmentId,
    'student-1',
    'company-1',
    status,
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

function createUseCase(internship: Internship | null) {
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(internship),
    update: vi.fn(),
  };
  const historyRepository = { create: vi.fn() };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };

  return {
    useCase: new FinalizeInternshipUseCase(
      internshipRepository as never,
      historyRepository as never,
      dateProvider as never,
    ),
    internshipRepository,
    historyRepository,
    dateProvider,
  };
}

describe('FinalizeInternshipUseCase', () => {
  it('finalizes a same-department GRADED internship and records its status history', async () => {
    const internship = createInternship(InternshipStatus.GRADED);
    const { useCase, internshipRepository, historyRepository, dateProvider } = createUseCase(internship);

    await useCase.execute({
      internshipId: internship.id,
      userId: 'academic-1',
      departmentId: 'department-1',
    });

    expect(internship.status).toBe(InternshipStatus.COMPLETED);
    expect(internshipRepository.update).toHaveBeenCalledWith(internship);
    expect(historyRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: InternshipStatus.GRADED,
      toStatus: InternshipStatus.COMPLETED,
      changedBy: 'academic-1',
      changedAt: now,
    }));
    expect(dateProvider.now).toHaveBeenCalledOnce();
  });

  it('rejects a cross-department request before date lookup or writes', async () => {
    const internship = createInternship(InternshipStatus.GRADED);
    const { useCase, internshipRepository, historyRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute({
      internshipId: internship.id,
      userId: 'academic-1',
      departmentId: 'department-2',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
  });

  it('rejects a non-GRADED state before persistence', async () => {
    const internship = createInternship(InternshipStatus.PENDING_EVALUATION);
    const { useCase, internshipRepository, historyRepository } = createUseCase(internship);

    await expect(useCase.execute({
      internshipId: internship.id,
      userId: 'academic-1',
      departmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
  });

  it('delegates transactional finalization to finalizationPersistence when provided', async () => {
    const internship = createInternship(InternshipStatus.GRADED);
    const { internshipRepository, historyRepository, dateProvider } = createUseCase(internship);
    const finalizationPersistence = { finalize: vi.fn().mockResolvedValue(undefined) };
    const useCase = new FinalizeInternshipUseCase(
      internshipRepository as never,
      historyRepository as never,
      dateProvider,
      finalizationPersistence,
    );

    await useCase.execute({
      internshipId: internship.id,
      userId: 'academic-1',
      departmentId: 'department-1',
    });

    expect(finalizationPersistence.finalize).toHaveBeenCalledWith({
      internshipId: internship.id,
      userId: 'academic-1',
      now,
    });
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
  });
})
