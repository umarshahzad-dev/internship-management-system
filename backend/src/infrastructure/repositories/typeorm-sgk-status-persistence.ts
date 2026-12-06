import { Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { Internship } from '../../domain/entities/internship.entity';
import { InternshipStatusHistory } from '../../domain/entities/internship-status-history.entity';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { SgkStatusHistory } from '../../domain/entities/sgk-status-history.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { PersistSgkStatusChangeInput, ISgkStatusPersistence } from '../../application/ports/sgk-status-persistence.port';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { ISgkStatusHistoryRepository } from '../../application/ports/sgk-status-history.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { SgkStatusHistoryEntity } from '../database/entities/sgk-status-history.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

@Injectable()
export class TypeOrmSgkStatusPersistence implements ISgkStatusPersistence {
  constructor(
    private readonly sgkTrackingRepository: ISgkTrackingRepository,
    private readonly historyRepository: ISgkStatusHistoryRepository,
    private readonly internshipRepository: IInternshipRepository,
    @Optional()
    private readonly internshipHistoryRepository?: IInternshipStatusHistoryRepository,
    @Optional()
    private readonly dataSource?: DataSource,
  ) {}

  async persistStatusChange(input: PersistSgkStatusChangeInput): Promise<void> {
    const { tracking, internship, newStatus, userId, changedAt, shouldTransitionInternship } = input;

    if (this.dataSource) {
      await this.dataSource.transaction(async (manager) => {
        const lockedTracking =
          typeof manager.findOne === 'function'
            ? await manager.findOne(SgkTrackingEntity, {
                where: { id: tracking.id },
                lock: { mode: 'pessimistic_write' },
              })
            : null;
        const currentSgkStatus = lockedTracking?.status ?? tracking.status;
        const allowed =
          (currentSgkStatus === SgkStatus.PENDING &&
            newStatus === SgkStatus.SUBMITTED) ||
          (currentSgkStatus === SgkStatus.SUBMITTED &&
            newStatus === SgkStatus.ACTIVE) ||
          (currentSgkStatus === SgkStatus.PENDING &&
            newStatus === SgkStatus.ACTIVE);
        if (!allowed) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            `Cannot transition from ${currentSgkStatus} to ${newStatus}`,
          );
        }

        await manager.update(
          SgkTrackingEntity,
          { id: tracking.id },
          { status: newStatus, updatedAt: changedAt },
        );

        const sgkHistory = manager.create(SgkStatusHistoryEntity, {
          id: randomUUID(),
          sgkTrackingId: tracking.id,
          fromStatus: currentSgkStatus,
          toStatus: newStatus,
          changedBy: userId,
          changedAt,
        });
        await manager.save(SgkStatusHistoryEntity, sgkHistory);

        if (shouldTransitionInternship) {
          const updateResult = await manager.update(
            InternshipEntity,
            { id: internship.id, status: InternshipStatus.APPROVED_PENDING_SGK },
            { status: InternshipStatus.ONGOING, updatedAt: changedAt },
          );

          if (
            updateResult?.affected === undefined ||
            updateResult.affected > 0
          ) {
            const internshipHistory = manager.create(InternshipStatusHistoryEntity, {
              id: randomUUID(),
              internshipId: internship.id,
              fromStatus: InternshipStatus.APPROVED_PENDING_SGK,
              toStatus: InternshipStatus.ONGOING,
              reason: 'SGK kaydı tamamlandı',
              changedBy: userId,
              changedAt,
            });
            await manager.save(InternshipStatusHistoryEntity, internshipHistory);
          }
        }
      });
      return;
    }

    const updatedTracking = new SgkTracking(
      tracking.id,
      tracking.internshipId,
      newStatus,
      tracking.documentPath,
      tracking.createdAt,
      changedAt,
    );
    await this.sgkTrackingRepository.update(updatedTracking);

    const history = new SgkStatusHistory(
      randomUUID(),
      tracking.id,
      tracking.status,
      newStatus,
      userId,
      changedAt,
    );
    await this.historyRepository.create(history);

    if (shouldTransitionInternship) {
      const updatedInternship = Internship.update(internship, {
        status: InternshipStatus.ONGOING,
        updatedAt: changedAt,
      });
      await this.internshipRepository.update(updatedInternship);

      if (this.internshipHistoryRepository) {
        const internshipHistory = new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          InternshipStatus.APPROVED_PENDING_SGK,
          InternshipStatus.ONGOING,
          'SGK kaydı tamamlandı',
          userId,
          changedAt,
        );
        await this.internshipHistoryRepository.create(internshipHistory);
      }
    }
  }
}
