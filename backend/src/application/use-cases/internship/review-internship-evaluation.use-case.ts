import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import {
  assertInternshipTransition,
  EVALUATION_ACTIVE_STATUSES,
} from '../../../domain/policies/internship-transitions';
import { IAcademicEvaluationReviewPersistence } from '../../ports/academic-evaluation-review-persistence.port';
import { IAcademicEvaluationReviewQueryRepository } from '../../ports/academic-evaluation-review-query-repository.port';
import { IDateProvider } from '../../ports/date-provider.port';

export class ReviewInternshipEvaluationUseCase {
  constructor(
    private readonly evaluationReviewQueryRepository: IAcademicEvaluationReviewQueryRepository,
    private readonly evaluationReviewPersistence: IAcademicEvaluationReviewPersistence,
    private readonly dateProvider: IDateProvider,
  ) {}

  async finalizeEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    body: { result: 'PASS' | 'FAIL'; note?: string },
  ): Promise<void> {
    const internship =
      await this.evaluationReviewQueryRepository.findInternshipWithStudent(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Access denied to other department records',
      );
    }

    const evaluation =
      await this.evaluationReviewQueryRepository.findEvaluation(id);
    if (!evaluation) {
      throw new DomainException(
        'EMPLOYER_EVALUATION_MISSING',
        'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.',
      );
    }

    const nextStatus =
      body.result === 'PASS'
        ? InternshipStatus.COMPLETED
        : InternshipStatus.REJECTED;
    assertInternshipTransition(
      internship.status,
      nextStatus,
      `Yalnızca EVALUATION veya GRADED durumundaki stajlar sonuçlandırılabilir (mevcut durum: ${internship.status})`,
    );

    const finalGrade =
      await this.evaluationReviewQueryRepository.findFinalGrade?.(id);
    if (finalGrade) {
      const numericPass = Number(finalGrade.finalScore) >= 50;
      if (
        (body.result === 'PASS' && !numericPass) ||
        (body.result === 'FAIL' && numericPass)
      ) {
        throw new DomainException(
          'INVALID_STATE_TRANSITION',
          `Sayısal değerlendirme sonucu (${finalGrade.finalScore} / ${finalGrade.letterGrade}) ile çelişen ${body.result} kararı verilemez.`,
        );
      }
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.evaluationReviewPersistence.finalize(
      internship,
      academicId,
      previousStatus,
      nextStatus,
      body.result,
      body.note?.trim() || undefined,
      now,
    );
  }

  async requestRevisionEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Düzeltme gerekçesi en az 10 karakter olmalıdır',
      );
    }

    const internship =
      await this.evaluationReviewQueryRepository.findInternshipWithStudent(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Access denied to other department records',
      );
    }

    if (
      !(EVALUATION_ACTIVE_STATUSES as readonly InternshipStatus[]).includes(
        internship.status,
      )
    ) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        `Değerlendirme aşaması defter revizyonu yalnızca PENDING_EVALUATION veya EVALUATION durumunda istenebilir (mevcut durum: ${internship.status})`,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.evaluationReviewPersistence.requestRevision(
      internship,
      academicId,
      previousStatus,
      reason.trim(),
      now,
    );
  }
}
