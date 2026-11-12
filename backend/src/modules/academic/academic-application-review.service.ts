import { Injectable } from '@nestjs/common';
import { IAcademicApplicationReviewPersistence } from '../../application/ports/academic-application-review-persistence.port';
import { IAcademicApplicationReviewQueryRepository } from '../../application/ports/academic-application-review-query-repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class AcademicApplicationReviewService {
  constructor(
    private readonly applicationReviewQueryRepository: IAcademicApplicationReviewQueryRepository,
    private readonly applicationReviewPersistence: IAcademicApplicationReviewPersistence,
    private readonly dateProvider: IDateProvider,
  ) {}

  async approveApplication(id: string, departmentId: string, academicId: string): Promise<void> {
    const internship = await this.applicationReviewQueryRepository.findInternshipWithStudentAndCompany(id);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot approve internship with status ${internship.status}. Expected PENDING_COMMISSION.`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.applicationReviewPersistence.approve(internship, departmentId, academicId, previousStatus, now);
  }

  async rejectApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Reddetme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.applicationReviewQueryRepository.findInternshipWithStudent(id);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot reject internship with status ${internship.status}`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.applicationReviewPersistence.reject(internship, academicId, previousStatus, reason.trim(), now);
  }

  async requestRevisionApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Düzeltme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.applicationReviewQueryRepository.findInternshipWithStudent(id);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot request revision for internship with status ${internship.status}`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.applicationReviewPersistence.requestRevision(
      internship,
      academicId,
      previousStatus,
      reason.trim(),
      now,
    );
  }
}
