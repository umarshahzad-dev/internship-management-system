export interface AcademicManualEvaluationInternshipRecord {
  id: string;
  departmentId: string;
}

export abstract class IAcademicManualEvaluationQueryRepository {
  abstract findInternshipWithCompany(id: string): Promise<AcademicManualEvaluationInternshipRecord | null>;
}
