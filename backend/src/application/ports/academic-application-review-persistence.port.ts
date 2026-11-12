import { AcademicApplicationReviewInternshipRecord } from './academic-application-review-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export abstract class IAcademicApplicationReviewPersistence {
  abstract approve(
    internship: AcademicApplicationReviewInternshipRecord,
    departmentId: string,
    academicId: string,
    previousStatus: InternshipStatus,
    changedAt: Date,
  ): Promise<void>;
  abstract reject(
    internship: AcademicApplicationReviewInternshipRecord,
    academicId: string,
    previousStatus: InternshipStatus,
    reason: string,
    changedAt: Date,
  ): Promise<void>;
  abstract requestRevision(
    internship: AcademicApplicationReviewInternshipRecord,
    academicId: string,
    previousStatus: InternshipStatus,
    reason: string,
    changedAt: Date,
  ): Promise<void>;
}
