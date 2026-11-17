import { describe, expect, it } from 'vitest';
import { Internship } from './internship.entity';
import { InternshipStatus } from '../enums/internship-status.enum';

const createInternship = (status: InternshipStatus): Internship =>
  new Internship(
    'internship-id',
    'department-id',
    'student-id',
    'company-id',
    status,
    new Date('2026-05-01T00:00:00.000Z'),
    new Date('2026-06-01T00:00:00.000Z'),
    {},
    false,
    null,
    null,
    new Date('2026-01-01T00:00:00.000Z'),
    new Date('2026-01-01T00:00:00.000Z'),
  );

describe('Internship current transition behavior', () => {
  it.each([
    ['PASS', InternshipStatus.COMPLETED],
    ['FAIL', InternshipStatus.REJECTED],
  ] as const)(
    'characterizes finalizeEvaluation from DRAFT as currently implemented (%s)',
    (result, expectedStatus) => {
      const internship = createInternship(InternshipStatus.DRAFT);
      const timestamp = new Date('2026-06-02T12:30:00.000Z');

      internship.finalizeEvaluation(result, 'academic-id', timestamp);

      expect(internship.status).toBe(expectedStatus);
      expect(internship.academicFinalizedAt).toBe(timestamp);
      expect(internship.academicFinalizedBy).toBe('academic-id');
      expect(internship.isLocked()).toBe(true);
    },
  );

  it('characterizes updateStatus allowing a direct DRAFT-to-EVALUATION update', () => {
    const internship = createInternship(InternshipStatus.DRAFT);

    internship.updateStatus(InternshipStatus.EVALUATION, new Date('2026-06-02T12:30:00.000Z'));

    expect(internship.status).toBe(InternshipStatus.EVALUATION);
    expect(internship.isLocked()).toBe(false);
  });

  it.each([InternshipStatus.EVALUATION, InternshipStatus.PENDING_EVALUATION])(
    'allows grading from %s at the domain level',
    (status) => {
      const internship = createInternship(status);

      internship.markAsGraded(new Date('2026-06-02T00:00:00.000Z'));

      expect(internship.status).toBe(InternshipStatus.GRADED);
      expect(internship.isLocked()).toBe(true);
    },
  );

  it('completes only from ONGOING after the internship end date', () => {
    const internship = createInternship(InternshipStatus.ONGOING);

    internship.completeOngoing(new Date('2026-06-01T00:00:00.000Z'));

    expect(internship.status).toBe(InternshipStatus.PENDING_EVALUATION);
  });

  it('rejects completion from REVISION_REQUESTED, as the current domain guard requires ONGOING', () => {
    const internship = createInternship(InternshipStatus.REVISION_REQUESTED);

    expect(() => internship.completeOngoing(new Date('2026-06-02T00:00:00.000Z'))).toThrow();
    expect(internship.status).toBe(InternshipStatus.REVISION_REQUESTED);
  });

  it('finalizes to COMPLETED only from GRADED', () => {
    const graded = createInternship(InternshipStatus.GRADED);
    const pendingEvaluation = createInternship(InternshipStatus.PENDING_EVALUATION);

    graded.finalize(new Date('2026-06-02T00:00:00.000Z'));

    expect(graded.status).toBe(InternshipStatus.COMPLETED);
    expect(() => pendingEvaluation.finalize(new Date('2026-06-02T00:00:00.000Z'))).toThrow();
    expect(pendingEvaluation.status).toBe(InternshipStatus.PENDING_EVALUATION);
  });
});
