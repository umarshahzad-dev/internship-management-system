import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import {
  IInternshipCompletionPersistence,
  InternshipCompletionPersistenceInput,
} from '../../application/ports/internship-completion-persistence.port';
import { InternshipEntity } from '../database/entities/internship.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';
import { InternshipMapper } from '../mappers/internship.mapper';

@Injectable()
export class TypeOrmInternshipCompletionPersistence extends IInternshipCompletionPersistence {
  private readonly logger = new Logger('CompleteInternshipUseCase');

  constructor(private readonly dataSource: DataSource) {
    super();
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
      // 1. Invalidate any prior unused tokens for this internship.
      await manager.update(
        EmployerTokenEntity,
        { internshipId: internship.id, isUsed: false },
        { isUsed: true, usedAt: now, consumedAt: now },
      );

      // 2. Generate and save the fresh evaluation token.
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

      // 3. Save the internship transition.
      await manager.save(
        InternshipEntity,
        InternshipMapper.toPersistence(internship),
      );

      // 4. Append the status history row.
      const historyEntity = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.PENDING_EVALUATION,
        reason: null,
        changedBy: currentUserId,
        changedAt: now,
      });
      await manager.save(InternshipStatusHistoryEntity, historyEntity);

      // 5. Enqueue the evaluation email in the outbox.
      if (!supervisorEmail && companyContactEmail) {
        this.logger.warn(
          `Supervisor email missing for internship ${internship.id}. Falling back to company.contactEmail: ${companyContactEmail}`,
        );
      }
      const targetEmail = supervisorEmail || companyContactEmail;

      if (targetEmail) {
        const outboxEntry = manager.create(NotificationOutboxEntity, {
          recipientEmail: targetEmail,
          subject: 'Öğrenci Staj Değerlendirme Anketi',
          body: `<p>Öğrencinin staj süreci tamamlanmıştır. Değerlendirme anketini doldurmak için tıklayın: <a href="${evaluationLink}">${evaluationLink}</a></p>`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
          lastError: null,
        });
        await manager.save(NotificationOutboxEntity, outboxEntry);
      }
    });
  }
}
