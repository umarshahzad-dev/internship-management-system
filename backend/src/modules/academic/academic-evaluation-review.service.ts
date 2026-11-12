import { Injectable } from '@nestjs/common';
import { IAcademicEvaluationReviewPersistence } from '../../application/ports/academic-evaluation-review-persistence.port';
import { IAcademicEvaluationReviewQueryRepository } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class AcademicEvaluationReviewService {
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
    const internship = await this.evaluationReviewQueryRepository.findInternshipWithStudent(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const evaluation = await this.evaluationReviewQueryRepository.findEvaluation(id);

    if (internship.status !== InternshipStatus.PENDING_EVALUATION || !evaluation) {
      throw new DomainException(
        'CONFLICT',
        'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.',
        409,
      );
    }

    const previousStatus = internship.status;
    const nextStatus =
      body.result === 'PASS' ? InternshipStatus.COMPLETED : InternshipStatus.REJECTED;
    const now = this.dateProvider.now();

    await this.evaluationReviewPersistence.finalize(
      internship,
      academicId,
      previousStatus,
      nextStatus,
      body.result,
      body.note,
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
      throw new DomainException('VALIDATION_ERROR', 'Düzeltme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.evaluationReviewQueryRepository.findInternshipWithStudent(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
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
