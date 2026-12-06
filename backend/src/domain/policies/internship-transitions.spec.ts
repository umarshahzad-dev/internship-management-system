import { describe, expect, it } from 'vitest';
import { InternshipStatus } from '../enums/internship-status.enum';
import {
  ALLOWED_INTERNSHIP_TRANSITIONS,
  assertInternshipTransition,
  canTransitionInternship,
  isTerminalInternshipStatus,
} from './internship-transitions';

const ALL_STATUSES = Object.values(InternshipStatus);

describe('internship-transitions policy', () => {
  it('enforces the exact permitted transition matrix across all statuses', () => {
    for (const from of ALL_STATUSES) {
      const allowed = ALLOWED_INTERNSHIP_TRANSITIONS[from];
      for (const to of ALL_STATUSES) {
        if (allowed.includes(to)) {
          expect(canTransitionInternship(from, to)).toBe(true);
          expect(() => assertInternshipTransition(from, to)).not.toThrow();
        } else {
          expect(canTransitionInternship(from, to)).toBe(false);
          expect(() => assertInternshipTransition(from, to)).toThrowError(
            /Cannot transition internship/,
          );
        }
      }
    }
  });

  it('locks terminal statuses from all outgoing transitions', () => {
    for (const status of [
      InternshipStatus.COMPLETED,
      InternshipStatus.REJECTED,
      InternshipStatus.WITHDRAWN,
      InternshipStatus.CANCELLED,
    ]) {
      expect(isTerminalInternshipStatus(status)).toBe(true);
      expect(ALLOWED_INTERNSHIP_TRANSITIONS[status]).toEqual([]);
    }
  });
});
