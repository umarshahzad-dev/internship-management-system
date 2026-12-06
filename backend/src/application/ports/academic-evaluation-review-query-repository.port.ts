import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicEvaluationReviewInternship {
  id: string;
  departmentId: string;
  status: InternshipStatus;
  student: { email: string };
  academicFinalizedAt: Date | null;
  academicFinalizedBy: string | null;
  academicNote?: string | null;
  locked?: boolean;
  employerLogsApprovedAt?: Date | null;
}

export interface AcademicEvaluationReviewRecord {
  id: string;
  internshipId: string;
}

export interface AcademicEvaluationFinalGradeRecord {
  id: string;
  internshipId: string;
  finalScore: number;
  letterGrade: string;
}

export abstract class IAcademicEvaluationReviewQueryRepository {
  abstract findInternshipWithStudent(id: string): Promise<AcademicEvaluationReviewInternship | null>;
  abstract findEvaluation(internshipId: string): Promise<AcademicEvaluationReviewRecord | null>;
  abstract findFinalGrade?(
    internshipId: string,
  ): Promise<AcademicEvaluationFinalGradeRecord | null>;
}
