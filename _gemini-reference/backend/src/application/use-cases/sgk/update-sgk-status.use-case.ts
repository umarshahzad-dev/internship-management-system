import { Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatusHistory } from '../../../domain/entities/sgk-status-history.entity';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { ISgkTrackingRepository } from '../../ports/sgk-tracking.repository.port';
import { ISgkStatusHistoryRepository } from '../../ports/sgk-status-history.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../ports/internship-status-history.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { SgkTrackingEntity } from '../../../infrastructure/database/entities/sgk-tracking.entity';
import { SgkStatusHistoryEntity } from '../../../infrastructure/database/entities/sgk-status-history.entity';
import { InternshipEntity } from '../../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../../infrastructure/database/entities/internship-status-history.entity';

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
    private readonly historyRepository: ISgkStatusHistoryRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly dateProvider: IDateProvider,
    @Optional()
    private readonly internshipHistoryRepository?: IInternshipStatusHistoryRepository,
    @Optional()
    private readonly dataSource?: DataSource,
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

    if (this.dataSource) {
      await this.dataSource.transaction(async (manager) => {
        // 1. Update SGK tracking
        await manager.update(
          SgkTrackingEntity,
          { id: tracking.id },
          { status: input.newStatus, updatedAt: now },
        );

        // 2. Insert SGK status history
        const sgkHist = manager.create(SgkStatusHistoryEntity, {
          id: randomUUID(),
          sgkTrackingId: tracking.id,
          fromStatus: tracking.status,
          toStatus: input.newStatus,
          changedBy: input.userId,
          changedAt: now,
        });
        await manager.save(SgkStatusHistoryEntity, sgkHist);

        // 3. Atomically transition internship to ONGOING and log status history
        if (shouldTransitionInternship) {
          await manager.update(
            InternshipEntity,
            { id: internship.id },
            { status: InternshipStatus.ONGOING, updatedAt: now },
          );

          const intHist = manager.create(InternshipStatusHistoryEntity, {
            id: randomUUID(),
            internshipId: internship.id,
            fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
            toStatus: InternshipStatus.ONGOING,
            reason: 'SGK kaydı tamamlandı',
            changedBy: input.userId,
            changedAt: now,
          });
          await manager.save(InternshipStatusHistoryEntity, intHist);
        }
      });
    } else {
      // Fallback for non-transactional contexts / pure unit tests
      const updatedTracking = new SgkTracking(
        tracking.id,
        tracking.internshipId,
        input.newStatus,
        tracking.documentPath,
        tracking.createdAt,
        now,
      );
      await this.sgkTrackingRepository.update(updatedTracking);

      const history = new SgkStatusHistory(
        randomUUID(),
        tracking.id,
        tracking.status,
        input.newStatus,
        input.userId,
        now,
      );
      await this.historyRepository.create(history);

      if (shouldTransitionInternship) {
        const updatedInternship = new Internship(
          internship.id,
          internship.departmentId,
          internship.studentId,
          internship.companyId,
          InternshipStatus.ONGOING,
          internship.startDate,
          internship.endDate,
          internship.gradingData,
          internship.locked,
          internship.approvedAt,
          internship.approvedBy,
          internship.createdAt,
          now,
          internship.employerApprovalIp,
          internship.employerApprovalTimestamp,
          internship.commissionApprovalUserId,
          internship.commissionApprovalTimestamp,
          internship.employerLogsApprovedAt,
        );
        await this.internshipRepository.update(updatedInternship);

        if (this.internshipHistoryRepository) {
          const intHistory = new InternshipStatusHistory(
            randomUUID(),
            internship.id,
            InternshipStatus.APPROVED_PENDING_SGK,
            InternshipStatus.ONGOING,
            'SGK kaydı tamamlandı',
            input.userId,
            now,
          );
          await this.internshipHistoryRepository.create(intHistory);
        }
      }
    }

    return {
      id: tracking.id,
      internshipId: tracking.internshipId,
      status: input.newStatus,
      documentPath: tracking.documentPath,
    };
  }
}
