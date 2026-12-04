import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicEmployerLinkInternshipRecord {
  id: string;
  departmentId: string;
  status: InternshipStatus;
  supervisorEmail?: string | null;
  supervisor?: { email?: string | null } | null;
  company?: { contactEmail?: string | null } | null;
}

export abstract class IAcademicEmployerLinkQueryRepository {
  abstract findInternshipWithCompany(id: string): Promise<AcademicEmployerLinkInternshipRecord | null>;
  abstract countTokensCreatedOnOrAfter(internshipId: string, createdAt: Date): Promise<number>;
  abstract hasActiveEvaluation?(internshipId: string): Promise<boolean>;
}
