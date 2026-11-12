import { AcademicEvaluationReviewInternship } from './academic-evaluation-review-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export abstract class IAcademicEvaluationReviewPersistence {
  abstract finalize(
    internship: AcademicEvaluationReviewInternship,
    academicId: string,
    previousStatus: InternshipStatus,
    nextStatus: InternshipStatus,
    result: 'PASS' | 'FAIL',
    note: string | undefined,
    finalizedAt: Date,
  ): Promise<void>;
  abstract requestRevision(
    internship: AcademicEvaluationReviewInternship,
    academicId: string,
    previousStatus: InternshipStatus,
    reason: string,
    changedAt: Date,
  ): Promise<void>;
}
