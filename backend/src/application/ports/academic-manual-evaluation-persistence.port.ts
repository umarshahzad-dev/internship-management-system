export interface AcademicManualEvaluationInput {
  id: string;
  departmentId: string;
  academicId: string;
  employerName: string;
  grades: Record<string, { letter: string; score: number }>;
  scannedFilePath: string | null;
  submittedAt: Date;
  overrideReason?: string | null;
}

export interface AcademicManualEvaluationResult {
  id: string;
  method: string;
}

export abstract class IAcademicManualEvaluationPersistence {
  abstract save(input: AcademicManualEvaluationInput): Promise<AcademicManualEvaluationResult>;
}
