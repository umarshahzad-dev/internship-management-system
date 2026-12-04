export interface PersistAcademicScoringInput {
  internshipId: string;
  finalGradeId: string;
  academicId: string;
  employerScore: number;
  academicScore: number;
  finalScore: number;
  letterGrade: string;
  now: Date;
}

export interface PersistAcademicScoringResult {
  id: string;
  internshipId: string;
  employerScore: number;
  academicScore: number;
  finalScore: number;
  letterGrade: string;
}

export abstract class IAcademicScoringPersistence {
  abstract persistScore(
    input: PersistAcademicScoringInput,
  ): Promise<PersistAcademicScoringResult>;
}
