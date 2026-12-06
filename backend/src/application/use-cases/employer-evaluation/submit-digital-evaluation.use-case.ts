import { parseEvaluationGrades } from './evaluation-grades';
import { randomUUID, createHash } from 'crypto';
import { EmployerEvaluation } from '../../../domain/entities/employer-evaluation.entity';
import { EmployerToken } from '../../../domain/entities/employer-token.entity';
import { IEmployerTokenRepository } from '../../ports/employer-token.repository.port';
import { IEmployerEvaluationRepository } from '../../ports/employer-evaluation.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IDigitalEvaluationPersistence } from '../../ports/digital-evaluation-persistence.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';

export interface SubmitDigitalEvaluationInput {
  plainToken: string;
  employerName: string;
  grades: Record<string, string>;
  comments?: string | null;
}

export interface SubmitDigitalEvaluationResult {
  id: string;
  internshipId: string;
  method: EvaluationMethod;
  submittedAt: string;
  employerLogsApprovedAt: string;
}

export class SubmitDigitalEvaluationUseCase {
  constructor(
    private readonly employerTokenRepository: IEmployerTokenRepository,
    private readonly employerEvaluationRepository: IEmployerEvaluationRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly dateProvider: IDateProvider,
    private readonly digitalEvaluationPersistence?: IDigitalEvaluationPersistence,
  ) {}

  async execute(
    input: SubmitDigitalEvaluationInput,
  ): Promise<SubmitDigitalEvaluationResult> {
    const tokenHash = createHash('sha256')
      .update(input.plainToken)
      .digest('hex');
    const token = await this.employerTokenRepository.findByTokenHash(tokenHash);

    if (!token) {
      throw new DomainException('NOT_FOUND', 'Invalid token');
    }
    if (token.type !== EmployerTokenType.EVALUATION) {
      throw new DomainException(
        'FORBIDDEN',
        'Token cannot be used for employer evaluation',
      );
    }
    if (token.isUsed) {
      throw new DomainException('TOKEN_USED', 'Token already used');
    }
    if (token.isExpired(this.dateProvider.now())) {
      throw new DomainException('TOKEN_EXPIRED', 'Token expired');
    }

    const internship = await this.internshipRepository.findById(
      token.internshipId,
    );
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }
    if (internship.status !== InternshipStatus.PENDING_EVALUATION) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Employer evaluation can only be submitted while awaiting evaluation',
      );
    }

    const existingEval =
      await this.employerEvaluationRepository.findByInternship(internship.id);
    if (existingEval) {
      throw new DomainException(
        'CONFLICT',
        'Evaluation already exists for this internship',
      );
    }

    const grades = parseEvaluationGrades(input.grades);
    const now = this.dateProvider.now();
    const evaluationId = randomUUID();

    if (this.digitalEvaluationPersistence) {
      const persisted =
        await this.digitalEvaluationPersistence.submitDigitalEvaluation({
          tokenHash,
          internshipId: internship.id,
          evaluationId,
          employerName: input.employerName,
          grades,
          comments: input.comments ?? null,
          now,
        });
      return {
        id: persisted.id,
        internshipId: persisted.internshipId,
        method: persisted.method,
        submittedAt: persisted.submittedAt.toISOString(),
        employerLogsApprovedAt: now.toISOString(),
      };
    }

    const evaluation = new EmployerEvaluation(
      evaluationId,
      internship.id,
      EvaluationMethod.DIGITAL,
      input.employerName,
      null,
      grades,
      input.comments ?? null,
      null,
      now,
      now,
    );

    internship.recordEmployerEvaluation(now, true);

    let saved: EmployerEvaluation;
    try {
      saved = await this.employerEvaluationRepository.create(evaluation);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505'
      ) {
        throw new DomainException(
          'CONFLICT',
          'Evaluation already exists for this internship',
        );
      }
      throw error;
    }

    await this.internshipRepository.update(internship);

    const usedToken = new EmployerToken(
      token.tokenHash,
      token.internshipId,
      token.type || EmployerTokenType.EVALUATION,
      token.expiresAt,
      true,
      now,
      token.createdAt,
    );
    await this.employerTokenRepository.update(usedToken);

    return {
      id: saved.id,
      internshipId: saved.internshipId,
      method: saved.method,
      submittedAt: saved.submittedAt.toISOString(),
      employerLogsApprovedAt: now.toISOString(),
    };
  }
}
