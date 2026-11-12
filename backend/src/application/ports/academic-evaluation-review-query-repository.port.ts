import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicEvaluationReviewInternship {
  id: string;
  departmentId: string;
  status: InternshipStatus;
  student: { email: string };
  academicFinalizedAt: Date | null;
  academicFinalizedBy: string | null;
}

export interface AcademicEvaluationReviewRecord {
  id: string;
  internshipId: string;
}

export abstract class IAcademicEvaluationReviewQueryRepository {
  abstract findInternshipWithStudent(id: string): Promise<AcademicEvaluationReviewInternship | null>;
  abstract findEvaluation(internshipId: string): Promise<AcademicEvaluationReviewRecord | null>;
}
