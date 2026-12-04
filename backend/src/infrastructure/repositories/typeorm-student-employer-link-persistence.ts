import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IStudentEmployerLinkPersistence, StudentEmployerLinkRenewal } from '../../application/ports/student-employer-link-persistence.port';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';
import { escapeHtml } from '../../common/utils/html-escape';

@Injectable()
export class TypeOrmStudentEmployerLinkPersistence implements IStudentEmployerLinkPersistence {
  constructor(private readonly dataSource: DataSource) {}

  saveRenewal(renewal: StudentEmployerLinkRenewal) {
    return this.dataSource.transaction(async (manager) => {
      await manager.update(
        EmployerTokenEntity,
        { internshipId: renewal.internshipId, isUsed: false },
        { isUsed: true, usedAt: renewal.createdAt, consumedAt: renewal.createdAt },
      );

      const newToken = manager.create(EmployerTokenEntity, {
        tokenHash: renewal.tokenHash,
        internshipId: renewal.internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt: renewal.expiresAt,
        isUsed: false,
        usedAt: null,
        consumedAt: null,
        createdAt: renewal.createdAt,
      });
      await manager.save(EmployerTokenEntity, newToken);

      if (renewal.recipientEmail) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientEmail: renewal.recipientEmail,
          subject: 'Öğrenci Staj Değerlendirme Anketi (Yenilenen Bağlantı)',
          body: `<p>Öğrencinin staj değerlendirme bağlantısı yenilendi. Anketi doldurmak için tıklayın: <a href="${escapeHtml(renewal.evaluationLink)}">${escapeHtml(renewal.evaluationLink)}</a></p>`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
          lastError: null,
        });
        await manager.save(NotificationOutboxEntity, outbox);
      }
    });
  }
}
