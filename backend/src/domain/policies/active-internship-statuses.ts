import { InternshipStatus } from '../enums/internship-status.enum';

export const ACTIVE_INTERNSHIP_STATUSES = [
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
] as const;
