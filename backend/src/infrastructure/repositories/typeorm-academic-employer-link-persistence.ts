import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IAcademicEmployerLinkPersistence, AcademicEmployerLinkRenewal } from '../../application/ports/academic-employer-link-persistence.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';

@Injectable()
export class TypeOrmAcademicEmployerLinkPersistence implements IAcademicEmployerLinkPersistence {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: IConfigProvider,
  ) {}

  saveRenewal(renewal: AcademicEmployerLinkRenewal) {
    return this.dataSource.transaction(async (manager) => {
      // Invalidate old unused tokens
      await manager
        .createQueryBuilder()
        .update(EmployerTokenEntity)
        .set({ isUsed: true })
        .where('internship_id = :id AND is_used = false', { id: renewal.internshipId })
        .execute();

      // Create new token
      const token = manager.create(EmployerTokenEntity, {
        tokenHash: renewal.tokenHash,
        internshipId: renewal.internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt: renewal.expiresAt,
        isUsed: false,
        usedAt: null,
      });
      await manager.save(token);

      const frontendUrls = await this.config.get<string>('FRONTEND_URLS', 'http://localhost:5183');
      const frontend = frontendUrls.split(',')[0].trim();
      const magicLink = `${frontend}/employer/evaluate?token=${renewal.plainToken}`;

      if (renewal.recipientEmail) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientEmail: renewal.recipientEmail,
          subject: 'Stajyer Değerlendirme Formu (Yeniden Gönderildi)',
          body: `Sayın yetkili, stajyer değerlendirme bağlantınız: ${magicLink}`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
        });
        await manager.save(outbox);
      }
    });
  }
}
