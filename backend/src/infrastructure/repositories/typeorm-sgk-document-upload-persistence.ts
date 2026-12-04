import { Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import {
  ISgkDocumentUploadPersistence,
  PersistSgkDocumentUploadInput,
  PersistSgkDocumentUploadResult,
} from '../../application/ports/sgk-document-upload-persistence.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { hasDateArrived } from '../../domain/policies/internship-date-range';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { SgkStatusHistoryEntity } from '../database/entities/sgk-status-history.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';

@Injectable()
export class TypeOrmSgkDocumentUploadPersistence extends ISgkDocumentUploadPersistence {
  constructor(@Optional() private readonly dataSource?: DataSource) {
    super();
  }

  async persistUpload(
    input: PersistSgkDocumentUploadInput,
  ): Promise<PersistSgkDocumentUploadResult> {
    if (!this.dataSource) {
      throw new Error('DataSource is required for TypeOrmSgkDocumentUploadPersistence');
    }

    return this.dataSource.transaction(async (manager) => {
      const tracking = await manager.findOne(SgkTrackingEntity, {
        where: { id: input.sgkTrackingId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!tracking) {
        throw new DomainException('NOT_FOUND', 'SGK tracking not found');
      }

      const internship = await manager.findOne(InternshipEntity, {
        where: { id: tracking.internshipId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }
      if (internship.departmentId !== input.departmentId) {
        throw new DomainException(
          'FORBIDDEN',
          'User cannot manage SGK for other departments',
        );
      }

      const previousSgkStatus = tracking.status;
      if (input.activate) {
        const allowed =
          previousSgkStatus === SgkStatus.PENDING ||
          previousSgkStatus === SgkStatus.SUBMITTED;
        if (!allowed) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            `Cannot transition from ${previousSgkStatus} to ${SgkStatus.ACTIVE}`,
          );
        }
      }

      const nextSgkStatus = input.activate ? SgkStatus.ACTIVE : SgkStatus.SUBMITTED;
      await manager.update(
        SgkTrackingEntity,
        { id: tracking.id },
        {
          status: nextSgkStatus,
          documentPath: input.documentPath,
          updatedAt: input.now,
        },
      );

      const sgkHistory = manager.create(SgkStatusHistoryEntity, {
        id: randomUUID(),
        sgkTrackingId: tracking.id,
        fromStatus: previousSgkStatus,
        toStatus: nextSgkStatus,
        changedBy: input.userId,
        changedAt: input.now,
      });
      await manager.save(SgkStatusHistoryEntity, sgkHistory);

      if (
        input.activate &&
        internship.status === InternshipStatus.APPROVED_PENDING_SGK &&
        hasDateArrived(internship.startDate, input.now)
      ) {
        const updatedInternship = await manager.update(
          InternshipEntity,
          { id: internship.id, status: InternshipStatus.APPROVED_PENDING_SGK },
          { status: InternshipStatus.ONGOING, updatedAt: input.now },
        );
        if (updatedInternship.affected === undefined || updatedInternship.affected > 0) {
          const internshipHistory = manager.create(InternshipStatusHistoryEntity, {
            id: randomUUID(),
            internshipId: internship.id,
            fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
            toStatus: InternshipStatus.ONGOING,
            reason: 'SGK kaydı tamamlandı',
            changedBy: input.userId,
            changedAt: input.now,
          });
          await manager.save(InternshipStatusHistoryEntity, internshipHistory);
        }
      }

      return {
        id: tracking.id,
        internshipId: tracking.internshipId,
        status: nextSgkStatus,
        documentPath: input.documentPath,
      };
    });
  }
}
