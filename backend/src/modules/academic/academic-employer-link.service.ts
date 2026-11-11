import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'crypto';
import { DataSource, MoreThanOrEqual, Repository } from 'typeorm';

import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';

@Injectable()
export class AcademicEmployerLinkService {
  private readonly logger = new Logger('AcademicService');

  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(EmployerTokenEntity)
    private readonly tokenRepository: Repository<EmployerTokenEntity>,
    private readonly dataSource: DataSource,
    private readonly config: IConfigProvider,
    private readonly dateProvider: IDateProvider,
  ) {}

  async resendEmployerLink(
    id: string,
    departmentId: string,
  ): Promise<{ success: boolean; message: string }> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { company: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const now = this.dateProvider.now();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    // Rate-limit: 3 per internship per hour
    const recentTokensCount = await this.tokenRepository.count({
      where: {
        internshipId: id,
        createdAt: MoreThanOrEqual(oneHourAgo),
      },
    });

    if (recentTokensCount >= 3) {
      throw new DomainException(
        'TOO_MANY_REQUESTS',
        'Bu staj için saatlik değerlendirme linki gönderme sınırına (3) ulaşıldı.',
        429,
      );
    }

    const plainToken = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
    const tokenHash = createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000); // 15 days expiry

    await this.dataSource.transaction(async (manager) => {
      // Invalidate old unused tokens
      await manager
        .createQueryBuilder()
        .update(EmployerTokenEntity)
        .set({ isUsed: true })
        .where('internship_id = :id AND is_used = false', { id })
        .execute();

      // Create new token
      const token = manager.create(EmployerTokenEntity, {
        tokenHash,
        internshipId: id,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt,
        isUsed: false,
        usedAt: null,
      });
      await manager.save(token);

      const frontendUrls = await this.config.get<string>('FRONTEND_URLS', 'http://localhost:5183');
      const frontend = frontendUrls.split(',')[0].trim();
      const magicLink = `${frontend}/employer/evaluate?token=${plainToken}`;

      const supervisorEmail =
        internship.supervisorEmail?.trim() ||
        internship.supervisor?.email?.trim() ||
        null;
      if (!supervisorEmail && internship.company?.contactEmail) {
        this.logger.warn(
          `Supervisor email missing for internship ${internship.id}. Falling back to company.contactEmail: ${internship.company.contactEmail}`,
        );
      }
      const targetEmail = supervisorEmail || internship.company?.contactEmail;

      if (targetEmail) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientEmail: targetEmail,
          subject: 'Stajyer Değerlendirme Formu (Yeniden Gönderildi)',
          body: `Sayın yetkili, stajyer değerlendirme bağlantınız: ${magicLink}`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
        });
        await manager.save(outbox);
      }
    });

    return { success: true, message: 'İşveren değerlendirme bağlantısı başarıyla yeniden gönderildi.' };
  }
}
