import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { CriterionGrade } from '../../domain/entities/employer-evaluation.entity';

export interface PersistDigitalEvaluationInput {
  tokenHash: string;
  internshipId: string;
  evaluationId: string;
  employerName: string;
  grades: Record<string, CriterionGrade>;
  comments: string | null;
  now: Date;
}

export interface PersistDigitalEvaluationResult {
  id: string;
  internshipId: string;
  method: EvaluationMethod;
  submittedAt: Date;
}

export abstract class IDigitalEvaluationPersistence {
  abstract submitDigitalEvaluation(
    input: PersistDigitalEvaluationInput,
  ): Promise<PersistDigitalEvaluationResult>;
}
