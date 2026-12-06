import { EmployerEvaluation } from '../../domain/entities/employer-evaluation.entity';

export abstract class IEmployerEvaluationRepository {
  abstract findByInternship(
    internshipId: string,
  ): Promise<EmployerEvaluation | null>;
  abstract create(evaluation: EmployerEvaluation): Promise<EmployerEvaluation>;
  abstract supersede?(
    evaluationId: string,
    academicId: string,
    reason: string,
    supersededAt: Date,
  ): Promise<void>;
}
