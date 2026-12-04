import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { UpdateDraftInternshipUseCase } from './update-draft-internship.use-case';

const now = new Date('2026-08-01T10:00:00.000Z');

function createInternship(status = InternshipStatus.DRAFT, locked = false) {
  return new Internship(
    'internship-1',
    'department-1',
    'student-1',
    'company-1',
    status,
    new Date('2026-09-01T00:00:00.000Z'),
    new Date('2026-09-15T00:00:00.000Z'),
    { existing: true },
    locked,
    null,
    null,
    new Date('2026-07-01T00:00:00.000Z'),
    new Date('2026-07-02T00:00:00.000Z'),
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    true,
    ['software'],
    'Remote backend scope',
    { fullName: 'Lead Eng', branch: 'R&D', title: 'Lead', email: 'lead@corp.test' },
    'Draft note',
  );
}

function createUseCase(internship: Internship | null) {
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(internship),
    update: vi.fn(async (updated: Internship) => updated),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };

  return {
    useCase: new UpdateDraftInternshipUseCase(
      internshipRepository as never,
      dateProvider as never,
    ),
    internshipRepository,
    dateProvider,
  };
}

describe('UpdateDraftInternshipUseCase', () => {
  it('updates supplied draft fields while retaining omitted values and returns the current projection', async () => {
    const internship = createInternship();
    const { useCase, internshipRepository, dateProvider } = createUseCase(internship);
    const startDate = new Date('2026-09-03T00:00:00.000Z');

    const result = await useCase.execute({
      internshipId: internship.id,
      currentUserId: internship.studentId,
      companyId: 'company-2',
      startDate,
    });

    expect(internshipRepository.findById).toHaveBeenCalledWith(internship.id);
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(internshipRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      id: internship.id,
      departmentId: internship.departmentId,
      studentId: internship.studentId,
      companyId: 'company-2',
      status: InternshipStatus.DRAFT,
      startDate,
      endDate: internship.endDate,
      gradingData: internship.gradingData,
      locked: false,
      isRemote: true,
      scope: ['software'],
      scopeOtherNote: 'Remote backend scope',
      supervisor: { fullName: 'Lead Eng', branch: 'R&D', title: 'Lead', email: 'lead@corp.test' },
      academicNote: 'Draft note',
      createdAt: internship.createdAt,
      updatedAt: now,
    }));
    expect(result).toEqual({
      id: internship.id,
      departmentId: internship.departmentId,
      studentId: internship.studentId,
      companyId: 'company-2',
      status: InternshipStatus.DRAFT,
      startDate: '2026-09-03',
      endDate: '2026-09-15',
      locked: false,
    });
  });

  it('rejects a missing internship before clock lookup or writes', async () => {
    const { useCase, internshipRepository, dateProvider } = createUseCase(null);

    await expect(useCase.execute({ internshipId: 'missing', currentUserId: 'student-1' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });

  it('rejects a non-owner before clock lookup or writes', async () => {
    const internship = createInternship();
    const { useCase, internshipRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute({ internshipId: internship.id, currentUserId: 'other-student' }))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });

  it('rejects a submitted internship before clock lookup or writes', async () => {
    const internship = createInternship(InternshipStatus.APPLIED);
    const { useCase, internshipRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute({ internshipId: internship.id, currentUserId: internship.studentId }))
      .rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });

  it('rejects a locked draft before clock lookup or writes', async () => {
    const internship = createInternship(InternshipStatus.DRAFT, true);
    const { useCase, internshipRepository, dateProvider } = createUseCase(internship);

    await expect(useCase.execute({ internshipId: internship.id, currentUserId: internship.studentId }))
      .rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });
});
