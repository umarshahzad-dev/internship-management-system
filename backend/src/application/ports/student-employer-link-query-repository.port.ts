import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentEmployerLinkInternshipRecord {
  id: string;
  studentId: string;
  status: InternshipStatus;
  supervisorEmail?: string | null;
  supervisor?: { email?: string | null } | null;
  company?: { contactEmail?: string | null } | null;
}

export abstract class IStudentEmployerLinkQueryRepository {
  abstract findInternshipWithContactDetails(
    internshipId: string,
  ): Promise<StudentEmployerLinkInternshipRecord | null>;
  abstract countTokensCreatedAfter(internshipId: string, createdAfter: Date): Promise<number>;
  abstract hasActiveEvaluation?(internshipId: string): Promise<boolean>;
}
