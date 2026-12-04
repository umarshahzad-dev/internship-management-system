import { Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { assertInternshipTransition } from '../../domain/policies/internship-transitions';
import {
  IInternshipCompletionPersistence,
  InternshipCompletionPersistenceInput,
} from '../../application/ports/internship-completion-persistence.port';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';
import { InternshipMapper } from '../mappers/internship.mapper';
import { escapeHtml } from '../../common/utils/html-escape';
import { NestApplicationLogger } from '../services/nest-application-logger.service';

@Injectable()
export class TypeOrmInternshipCompletionPersistence extends IInternshipCompletionPersistence {
  private readonly logger: IApplicationLogger;

  constructor(
    private readonly dataSource: DataSource,
    @Optional() logger?: IApplicationLogger,
  ) {
    super();
    this.logger = logger ?? new NestApplicationLogger();
  }

  async persistTransaction({
    internship,
    previousStatus,
    currentUserId,
    now,
    tokenHash,
    expiresAt,
    supervisorEmail,
    companyContactEmail,
    evaluationLink,
  }: InternshipCompletionPersistenceInput): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const locked =
        typeof manager.findOne === 'function'
          ? await manager.findOne(InternshipEntity, {
              where: { id: internship.id },
              lock: { mode: 'pessimistic_write' },
            })
          : null;
      const effectiveStatus =
        locked && locked.status ? locked.status : previousStatus;
      assertInternshipTransition(
        effectiveStatus,
        InternshipStatus.PENDING_EVALUATION,
        'Only ONGOING internships can be completed',
      );

      await manager.update(
        EmployerTokenEntity,
        { internshipId: internship.id, isUsed: false },
        { isUsed: true, usedAt: now, consumedAt: now },
      );

      const tokenEntity = manager.create(EmployerTokenEntity, {
        tokenHash,
        internshipId: internship.id,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt,
        isUsed: false,
        usedAt: null,
        consumedAt: null,
        createdAt: now,
      });
      await manager.save(EmployerTokenEntity, tokenEntity);

      await manager.update(
        DailyLogEntity,
        { internshipId: internship.id },
        { revisionFlagged: false, revisionRequested: false },
      );
      await manager.save(
        InternshipEntity,
        InternshipMapper.toPersistence(internship),
      );

      const historyEntity = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: effectiveStatus,
        toStatus: InternshipStatus.PENDING_EVALUATION,
        reason: null,
        changedBy: currentUserId,
        changedAt: now,
      });
      await manager.save(InternshipStatusHistoryEntity, historyEntity);

      if (!supervisorEmail && companyContactEmail) {
        this.logger.warn(
          'CompleteInternshipUseCase',
          `Supervisor email missing for internship ${internship.id}. Falling back to company.contactEmail: ${companyContactEmail}`,
        );
      }
      const targetEmail = supervisorEmail || companyContactEmail;

      if (targetEmail) {
        const outboxEntry = manager.create(NotificationOutboxEntity, {
          recipientEmail: targetEmail,
          subject: 'Öğrenci Staj Değerlendirme Anketi',
          body: `<p>Öğrencinin staj süreci tamamlanmıştır. Değerlendirme anketini doldurmak için tıklayın: <a href="${escapeHtml(evaluationLink)}">${escapeHtml(evaluationLink)}</a></p>`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
          lastError: null,
        });
        await manager.save(NotificationOutboxEntity, outboxEntry);
      }
    });
  }
}
