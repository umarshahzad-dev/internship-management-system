import { describe, expect, it, vi } from 'vitest';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { Internship } from '../../domain/entities/internship.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { StudentLogbookSubmissionService } from './student-logbook-submission.service';

describe('Student logbook submission composition', () => {
  it('records the current conflict when a complete revision-requested logbook reaches domain completion', async () => {
    const internshipId = 'internship-revision-1';
    const studentId = 'student-1';
    const workingDay = new Date('2026-03-02T00:00:00.000Z');
    const domainInternship = new Internship(
      internshipId,
      'department-1',
      studentId,
      'company-1',
      InternshipStatus.REVISION_REQUESTED,
      new Date('2026-03-02T00:00:00.000Z'),
      new Date('2026-03-03T00:00:00.000Z'),
      {},
      false,
      null,
      null,
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-01-01T00:00:00.000Z'),
    );
    const completionPersistence = { persistTransaction: vi.fn() };
    const completeInternshipUseCase = new CompleteInternshipUseCase(
      { findById: vi.fn().mockResolvedValue(domainInternship) } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { now: vi.fn().mockReturnValue(new Date('2026-03-04T00:00:00.000Z')) } as never,
      {} as never,
      completionPersistence as never,
    );
    const generateLogbook = { execute: vi.fn() };
    const service = new StudentLogbookSubmissionService(
      {
        findInternship: vi.fn().mockResolvedValue({
          id: internshipId,
          studentId,
          departmentId: 'department-1',
          status: InternshipStatus.REVISION_REQUESTED,
          startDate: workingDay,
          endDate: new Date('2026-03-03T00:00:00.000Z'),
        }),
        findHolidays: vi.fn().mockResolvedValue([]),
        findDailyLogs: vi.fn().mockResolvedValue([{ logDate: workingDay }]),
      } as never,
      {
        calculate: vi.fn().mockReturnValue({ workingDays: [workingDay], workingDaysCount: 1 }),
      } as never,
      completeInternshipUseCase,
      generateLogbook as never,
    );

    await expect(service.submitLogbook(internshipId, studentId)).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
      statusCode: 409,
    });

    expect(domainInternship.status).toBe(InternshipStatus.REVISION_REQUESTED);
    expect(completionPersistence.persistTransaction).not.toHaveBeenCalled();
    expect(generateLogbook.execute).not.toHaveBeenCalled();
  });
});
