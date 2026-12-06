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

describe('Internship canonical transition guards', () => {
  it.each([
    ['PASS', InternshipStatus.COMPLETED],
    ['FAIL', InternshipStatus.REJECTED],
  ] as const)(
    'finalizes from EVALUATION or GRADED (%s -> %s) and blocks non-evaluation states',
    (result, expectedStatus) => {
      const evalInternship = createInternship(InternshipStatus.EVALUATION);
      const draftInternship = createInternship(InternshipStatus.DRAFT);
      const timestamp = new Date('2026-06-02T12:30:00.000Z');

      evalInternship.finalizeEvaluation(result, 'academic-id', timestamp, 'Final note');

      expect(evalInternship.status).toBe(expectedStatus);
      expect(evalInternship.academicFinalizedAt).toBe(timestamp);
      expect(evalInternship.academicFinalizedBy).toBe('academic-id');
      expect(evalInternship.academicNote).toBe('Final note');
      expect(evalInternship.isLocked()).toBe(true);

      expect(() =>
        draftInternship.finalizeEvaluation(result, 'academic-id', timestamp),
      ).toThrow();
    },
  );

  it('allows grading strictly from EVALUATION and locks the internship', () => {
    const evalInternship = createInternship(InternshipStatus.EVALUATION);
    const pendingEval = createInternship(InternshipStatus.PENDING_EVALUATION);

    evalInternship.markAsGraded(new Date('2026-06-02T00:00:00.000Z'));

    expect(evalInternship.status).toBe(InternshipStatus.GRADED);
    expect(evalInternship.isLocked()).toBe(true);
    expect(() =>
      pendingEval.markAsGraded(new Date('2026-06-02T00:00:00.000Z')),
    ).toThrow();
  });

  it('prevents logbook revision from terminal states and returns active evaluation to ONGOING', () => {
    const completed = createInternship(InternshipStatus.COMPLETED);
    const pendingEval = createInternship(InternshipStatus.PENDING_EVALUATION);

    expect(() => completed.requestLogbookRevision('Needs fix')).toThrow();
    pendingEval.requestLogbookRevision('Günlük detayları eksik');
    expect(pendingEval.status).toBe(InternshipStatus.ONGOING);
    expect(pendingEval.academicNote).toBe('Günlük detayları eksik');
    expect(pendingEval.isLocked()).toBe(false);
  });

  it('enforces explicit allowlist on student withdrawal', () => {
    const commission = createInternship(InternshipStatus.PENDING_COMMISSION);
    const approvedSgk = createInternship(InternshipStatus.APPROVED_PENDING_SGK);

    commission.withdraw();
    expect(commission.status).toBe(InternshipStatus.WITHDRAWN);
    expect(commission.isLocked()).toBe(true);
    expect(() => approvedSgk.withdraw()).toThrow();
  });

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

  it('preserves trailing fields across partial updates while supporting explicit null resets', () => {
    const updatedAt = new Date('2026-06-05T00:00:00.000Z');
    const existing = new Internship(
      'internship-id',
      'department-id',
      'student-id',
      'company-id',
      InternshipStatus.APPROVED_PENDING_SGK,
      new Date('2026-05-01T00:00:00.000Z'),
      new Date('2026-06-01T00:00:00.000Z'),
      { weight: 0.4 },
      true,
      new Date('2026-04-20T00:00:00.000Z'),
      'academic-1',
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-01-02T00:00:00.000Z'),
      '192.0.2.10',
      new Date('2026-04-15T00:00:00.000Z'),
      'commission-1',
      new Date('2026-04-18T00:00:00.000Z'),
      new Date('2026-05-20T00:00:00.000Z'),
      new Date('2026-06-02T00:00:00.000Z'),
      'finalizer-1',
      true,
      ['software', 'testing'],
      'custom scope',
      { fullName: 'Ada Lead', branch: 'CS', title: 'CTO', email: 'ada@corp.test' },
      'Keep note',
    );

    const next = Internship.update(existing, {
      status: InternshipStatus.ONGOING,
      approvedAt: null,
      updatedAt,
    });

    expect(next.status).toBe(InternshipStatus.ONGOING);
    expect(next.approvedAt).toBeNull();
    expect(next.approvedBy).toBe('academic-1');
    expect(next.updatedAt).toBe(updatedAt);
    expect(next.isRemote).toBe(true);
    expect(next.scope).toEqual(['software', 'testing']);
    expect(next.scopeOtherNote).toBe('custom scope');
    expect(next.supervisor).toEqual({
      fullName: 'Ada Lead',
      branch: 'CS',
      title: 'CTO',
      email: 'ada@corp.test',
    });
    expect(next.academicNote).toBe('Keep note');
    expect(next.academicFinalizedBy).toBe('finalizer-1');
  });

  it('throws DomainException VALIDATION_ERROR from constructor invariants and blocks illegal state transitions or terminal unlocks in update()', () => {
    expect(
      () =>
        new Internship(
          '',
          'dept-1',
          'student-1',
          'company-1',
          InternshipStatus.DRAFT,
          new Date('2026-05-01T00:00:00.000Z'),
          new Date('2026-06-01T00:00:00.000Z'),
          {},
          false,
          null,
          null,
          new Date('2026-01-01T00:00:00.000Z'),
          new Date('2026-01-01T00:00:00.000Z'),
        ),
    ).toThrow(expect.objectContaining({ code: 'VALIDATION_ERROR' }));

    const draft = createInternship(InternshipStatus.DRAFT);
    expect(() =>
      Internship.update(draft, { status: InternshipStatus.COMPLETED }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_STATE_TRANSITION' }));

    const completed = createInternship(InternshipStatus.COMPLETED);
    expect(() => Internship.update(completed, { locked: false })).toThrow(
      expect.objectContaining({ code: 'INVALID_STATE_TRANSITION' }),
    );
  });
});
