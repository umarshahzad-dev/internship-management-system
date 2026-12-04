import { describe, expect, it } from 'vitest';
import { InternshipStatus } from '../enums/internship-status.enum';
import { ACTIVE_INTERNSHIP_STATUSES } from './active-internship-statuses';

describe('ACTIVE_INTERNSHIP_STATUSES', () => {
  it('includes GRADED and preserves all active lifecycle statuses blocking another active application', () => {
    expect(ACTIVE_INTERNSHIP_STATUSES).toEqual([
      InternshipStatus.DRAFT,
      InternshipStatus.PENDING_COMMISSION,
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.ONGOING,
      InternshipStatus.PENDING_EVALUATION,
      InternshipStatus.GRADED,
      InternshipStatus.REVISION_REQUESTED,
      InternshipStatus.APPLIED,
      InternshipStatus.REVISION,
      InternshipStatus.APPROVED,
      InternshipStatus.EVALUATION,
      InternshipStatus.PENDING_EMPLOYER,
    ]);
  });
});
