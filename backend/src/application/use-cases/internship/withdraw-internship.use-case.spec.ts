import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { WithdrawInternshipUseCase } from './withdraw-internship.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createInternship(status: InternshipStatus, studentId = 'student-1') {
  return new Internship(
    'internship-1',
    'department-1',
    studentId,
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

function createUseCase(internship: Internship) {
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(internship),
    update: vi.fn(),
  };
  const historyRepository = { create: vi.fn() };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new WithdrawInternshipUseCase(
    internshipRepository as never,
    historyRepository as never,
    dateProvider as never,
  );

  return { useCase, internshipRepository, historyRepository, dateProvider };
}

describe('WithdrawInternshipUseCase', () => {
  it('withdraws a draft owned by the caller, locks it, and records history', async () => {
    const internship = createInternship(InternshipStatus.DRAFT);
    const { useCase, internshipRepository, historyRepository } = createUseCase(internship);

    await useCase.execute(internship.id, 'student-1');

    expect(internshipRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      id: internship.id,
      status: InternshipStatus.WITHDRAWN,
      locked: true,
    }));
    expect(historyRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship.id,
      fromStatus: InternshipStatus.DRAFT,
      toStatus: InternshipStatus.WITHDRAWN,
      changedBy: 'student-1',
      changedAt: now,
    }));
  });

  it('rejects a different student before date lookup or writes', async () => {
    const internship = createInternship(InternshipStatus.DRAFT);
    const { useCase, internshipRepository, historyRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute(internship.id, 'student-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
  });

  it('blocks withdrawal after the internship is ongoing', async () => {
    const internship = createInternship(InternshipStatus.ONGOING);
    const { useCase, internshipRepository, historyRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute(internship.id, 'student-1'))
      .rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION', statusCode: 409 });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
    expect(historyRepository.create).not.toHaveBeenCalled();
  });
});
