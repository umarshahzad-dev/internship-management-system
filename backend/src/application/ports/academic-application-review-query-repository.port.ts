import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicApplicationReviewInternshipRecord {
  id: string;
  departmentId: string;
  status: InternshipStatus;
  student: { email: string; firstName: string; lastName: string };
  commissionApprovalTimestamp?: Date | null;
  commissionApprovalUserId?: string | null;
  locked?: boolean;
}

export abstract class IAcademicApplicationReviewQueryRepository {
  abstract findInternshipWithStudentAndCompany(id: string): Promise<AcademicApplicationReviewInternshipRecord | null>;
  abstract findInternshipWithStudent(id: string): Promise<AcademicApplicationReviewInternshipRecord | null>;
}
