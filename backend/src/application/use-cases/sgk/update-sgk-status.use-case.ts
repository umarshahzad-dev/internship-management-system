import { Injectable } from '@nestjs/common';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { ISgkTrackingRepository } from '../../ports/sgk-tracking.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { ISgkStatusPersistence } from '../../ports/sgk-status-persistence.port';
import { DomainException } from '../../../common/exceptions/domain.exception';

export interface UpdateSgkStatusInput {
  sgkTrackingId: string;
  newStatus: SgkStatus;
  userId: string;
  departmentId: string;
}

export interface UpdateSgkStatusResult {
  id: string;
  internshipId: string;
  status: SgkStatus;
  documentPath: string | null;
}

@Injectable()
export class UpdateSgkStatusUseCase {
  constructor(
    private readonly sgkTrackingRepository: ISgkTrackingRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly dateProvider: IDateProvider,
    private readonly statusPersistence: ISgkStatusPersistence,
  ) {}

  async execute(input: UpdateSgkStatusInput): Promise<UpdateSgkStatusResult> {
    const tracking = await this.sgkTrackingRepository.findById(
      input.sgkTrackingId,
    );
    if (!tracking)
      throw new DomainException('NOT_FOUND', 'SGK tracking not found', 404);

    const internship = await this.internshipRepository.findById(
      tracking.internshipId,
    );
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);

    if (internship.departmentId !== input.departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'User cannot manage SGK for other departments',
        403,
      );
    }

    const allowed =
      (tracking.status === SgkStatus.PENDING &&
        input.newStatus === SgkStatus.SUBMITTED) ||
      (tracking.status === SgkStatus.SUBMITTED &&
        input.newStatus === SgkStatus.ACTIVE) ||
      (tracking.status === SgkStatus.PENDING &&
        input.newStatus === SgkStatus.ACTIVE);
    if (!allowed) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        `Cannot transition from ${tracking.status} to ${input.newStatus}`,
        409,
      );
    }

    const now = this.dateProvider.now();
    const shouldTransitionInternship =
      input.newStatus === SgkStatus.ACTIVE &&
      internship.status === InternshipStatus.APPROVED_PENDING_SGK;

    await this.statusPersistence.persistStatusChange({
      tracking,
      internship,
      newStatus: input.newStatus,
      userId: input.userId,
      changedAt: now,
      shouldTransitionInternship,
    });

    return {
      id: tracking.id,
      internshipId: tracking.internshipId,
      status: input.newStatus,
      documentPath: tracking.documentPath,
    };
  }
}
