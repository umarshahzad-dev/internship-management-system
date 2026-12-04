import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicManualEvaluationInternshipRecord {
  id: string;
  departmentId: string;
  status: InternshipStatus;
}

export abstract class IAcademicManualEvaluationQueryRepository {
  abstract findInternshipWithCompany(id: string): Promise<AcademicManualEvaluationInternshipRecord | null>;
}
