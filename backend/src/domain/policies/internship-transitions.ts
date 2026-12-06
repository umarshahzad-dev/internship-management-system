import { DomainException } from '../exceptions/domain.exception';
import { InternshipStatus } from '../enums/internship-status.enum';

export const TERMINAL_INTERNSHIP_STATUSES = [
  InternshipStatus.COMPLETED,
  InternshipStatus.REJECTED,
  InternshipStatus.WITHDRAWN,
] as const;

export const WITHDRAWABLE_INTERNSHIP_STATUSES = [
  InternshipStatus.DRAFT,
  InternshipStatus.PENDING_EMPLOYER,
  InternshipStatus.PENDING_COMMISSION,
  InternshipStatus.REVISION_REQUESTED,
] as const;

export const EVALUATION_ACTIVE_STATUSES = [
  InternshipStatus.PENDING_EVALUATION,
  InternshipStatus.EVALUATION,
] as const;

export const ALLOWED_INTERNSHIP_TRANSITIONS: Record<
  InternshipStatus,
  readonly InternshipStatus[]
> = {
  [InternshipStatus.DRAFT]: [
    InternshipStatus.PENDING_COMMISSION,
    InternshipStatus.WITHDRAWN,
  ],
  [InternshipStatus.REVISION_REQUESTED]: [
    InternshipStatus.DRAFT,
    InternshipStatus.PENDING_COMMISSION,
    InternshipStatus.WITHDRAWN,
  ],
  [InternshipStatus.PENDING_EMPLOYER]: [
    InternshipStatus.PENDING_COMMISSION,
    InternshipStatus.WITHDRAWN,
  ],
  [InternshipStatus.PENDING_COMMISSION]: [
    InternshipStatus.APPROVED_PENDING_SGK,
    InternshipStatus.REVISION_REQUESTED,
    InternshipStatus.REJECTED,
    InternshipStatus.WITHDRAWN,
  ],
  [InternshipStatus.APPROVED_PENDING_SGK]: [InternshipStatus.ONGOING],
  [InternshipStatus.ONGOING]: [InternshipStatus.PENDING_EVALUATION],
  [InternshipStatus.PENDING_EVALUATION]: [
    InternshipStatus.EVALUATION,
    InternshipStatus.ONGOING,
  ],
  [InternshipStatus.EVALUATION]: [
    InternshipStatus.ONGOING,
    InternshipStatus.GRADED,
    InternshipStatus.COMPLETED,
    InternshipStatus.REJECTED,
  ],
  [InternshipStatus.GRADED]: [
    InternshipStatus.COMPLETED,
    InternshipStatus.REJECTED,
  ],
  [InternshipStatus.COMPLETED]: [],
  [InternshipStatus.REJECTED]: [],
  [InternshipStatus.WITHDRAWN]: [],
  // Legacy statuses kept for PostgreSQL enum compatibility — no outgoing transitions.
  [InternshipStatus.APPLIED]: [],
  [InternshipStatus.REVISION]: [],
  [InternshipStatus.APPROVED]: [],
  [InternshipStatus.CANCELLED]: [],
};

export function isTerminalInternshipStatus(status: InternshipStatus): boolean {
  return (
    (TERMINAL_INTERNSHIP_STATUSES as readonly InternshipStatus[]).includes(status) ||
    status === InternshipStatus.CANCELLED
  );
}

export function canTransitionInternship(
  from: InternshipStatus,
  to: InternshipStatus,
): boolean {
  return (ALLOWED_INTERNSHIP_TRANSITIONS[from] ?? []).includes(to);
}

export function assertInternshipTransition(
  from: InternshipStatus,
  to: InternshipStatus,
  message?: string,
): void {
  if (!canTransitionInternship(from, to)) {
    throw new DomainException(
      'INVALID_STATE_TRANSITION',
      message ?? `Cannot transition internship from ${from} to ${to}`,
    );
  }
}
