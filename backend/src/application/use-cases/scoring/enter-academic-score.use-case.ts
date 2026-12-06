import { randomUUID } from 'crypto';
import { FinalGrade } from '../../../domain/entities/final-grade.entity';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../ports/internship-status-history.repository.port';
import { IEmployerEvaluationRepository } from '../../ports/employer-evaluation.repository.port';
import { IFinalGradeRepository } from '../../ports/final-grade.repository.port';
import { IAcademicScoringPersistence } from '../../ports/academic-scoring-persistence.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { calculateAcademicScore } from '../../../domain/services/academic-score-calculator';
import type { AcademicGradingData } from '../../../domain/services/academic-score-calculator';

export interface EnterAcademicScoreInput {
  internshipId: string;
  academicId: string;
  academicDepartmentId: string;
  logQuality: number;
  reportQuality: number;
}

export interface EnterAcademicScoreResult {
  id: string;
  internshipId: string;
  employerScore: number;
  academicScore: number;
  finalScore: number;
  letterGrade: string;
}

export class EnterAcademicScoreUseCase {
  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly internshipHistoryRepository: IInternshipStatusHistoryRepository,
    private readonly employerEvaluationRepository: IEmployerEvaluationRepository,
    private readonly finalGradeRepository: IFinalGradeRepository,
    private readonly dateProvider: IDateProvider,
    private readonly scoringPersistence?: IAcademicScoringPersistence,
  ) {}

  async execute(
    input: EnterAcademicScoreInput,
  ): Promise<EnterAcademicScoreResult> {
    if (!Number.isFinite(input.logQuality) || input.logQuality < 0 || input.logQuality > 100)
      throw new DomainException(
        'VALIDATION_ERROR',
        'Log quality must be between 0 and 100',
      );
    if (!Number.isFinite(input.reportQuality) || input.reportQuality < 0 || input.reportQuality > 100)
      throw new DomainException(
        'VALIDATION_ERROR',
        'Report quality must be between 0 and 100',
      );

    const internship = await this.internshipRepository.findById(
      input.internshipId,
    );
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found');
    if (internship.departmentId !== input.academicDepartmentId)
      throw new DomainException(
        'FORBIDDEN',
        'Academic cannot score other departments',
      );

    // CRITICAL: Only allow grading when status is EVALUATION
    if (internship.status !== InternshipStatus.EVALUATION) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Only EVALUATION internships can be graded',
      );
    }

    const oldStatus = internship.status;

    const evaluation = await this.employerEvaluationRepository.findByInternship(
      internship.id,
    );
    if (!evaluation)
      throw new DomainException(
        'EMPLOYER_EVALUATION_MISSING',
        'Employer evaluation is required before academic scoring',
      );

    const employerScore = evaluation.calculateEmployerScore();
    const score = calculateAcademicScore(
      input.logQuality,
      input.reportQuality,
      employerScore,
      internship.gradingData as AcademicGradingData,
    );

    const now = this.dateProvider.now();
    const finalGradeId = randomUUID();

    if (this.scoringPersistence) {
      return this.scoringPersistence.persistScore({
        internshipId: internship.id,
        finalGradeId,
        academicId: input.academicId,
        employerScore,
        academicScore: score.academicScore,
        finalScore: score.finalScore,
        letterGrade: score.letterGrade,
        now,
      });
    }

    const finalGrade = new FinalGrade(
      finalGradeId,
      internship.id,
      employerScore,
      score.academicScore,
      score.finalScore,
      score.letterGrade,
      now,
      now,
    );
    let saved: FinalGrade;
    try {
      saved = await this.finalGradeRepository.create(finalGrade);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505'
      ) {
        throw new DomainException(
          'CONFLICT',
          'Final grade already exists for this internship',
        );
      }
      throw error;
    }

    // Securely update status via domain method
    internship.markAsGraded(now);
    await this.internshipRepository.update(internship);

    const history = new InternshipStatusHistory(
      randomUUID(),
      internship.id,
      oldStatus,
      internship.status,
      null,
      input.academicId,
      now,
    );
    await this.internshipHistoryRepository.create(history);

    return {
      id: saved.id,
      internshipId: saved.internshipId,
      employerScore: saved.employerScore,
      academicScore: saved.academicScore,
      finalScore: saved.finalScore,
      letterGrade: saved.letterGrade,
    };
  }
}
