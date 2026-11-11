import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, MoreThan, Repository } from 'typeorm';
import { createHash } from 'crypto';

import { DomainException } from '../../common/exceptions/domain.exception';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';

@Injectable()
export class StudentEmployerLinkService {
  private readonly logger = new Logger('StudentService');

  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(EmployerTokenEntity)
    private readonly tokenRepo: Repository<EmployerTokenEntity>,
    private readonly tokenGenerator: ITokenGenerator,
    private readonly dateProvider: IDateProvider,
    private readonly configProvider: IConfigProvider,
    private readonly dataSource: DataSource,
  ) {}

  async resendEmployerLink(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
      relations: { company: true },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.PENDING_EVALUATION &&
      internship.status !== InternshipStatus.EVALUATION
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca işveren değerlendirmesi bekleyen stajlarda link yenilenebilir',
        409,
      );
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const tokensInLastHour = await this.tokenRepo.count({
      where: {
        internshipId,
        createdAt: MoreThan(oneHourAgo),
      },
    });

    if (tokensInLastHour >= 3) {
      throw new DomainException(
        'TOO_MANY_REQUESTS',
        'İşveren değerlendirme linki saatte en fazla 3 kez yenilenebilir',
        429,
      );
    }

    const now = this.dateProvider.now();
    const plainToken = this.tokenGenerator.generateRandomToken(32);
    const tokenHash = createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

    const frontendUrls = await this.configProvider.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5173',
    );
    const evaluationLink = `${frontendUrls.split(',')[0].trim()}/employer/evaluate/${plainToken}`;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        EmployerTokenEntity,
        { internshipId, isUsed: false },
        { isUsed: true, usedAt: now, consumedAt: now },
      );

      const newToken = manager.create(EmployerTokenEntity, {
        tokenHash,
        internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt,
        isUsed: false,
        usedAt: null,
        consumedAt: null,
        createdAt: now,
      });
      await manager.save(EmployerTokenEntity, newToken);

      const supervisorEmail = internship.supervisorEmail?.trim() || internship.supervisor?.email?.trim() || null;
      if (!supervisorEmail && internship.company?.contactEmail) {
        this.logger.warn(
          `Supervisor email missing for internship ${internship.id}. Falling back to company.contactEmail: ${internship.company.contactEmail}`,
        );
      }
      const targetEmail = supervisorEmail || internship.company?.contactEmail;

      if (targetEmail) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientEmail: targetEmail,
          subject: 'Öğrenci Staj Değerlendirme Anketi (Yenilenen Bağlantı)',
          body: `<p>Öğrencinin staj değerlendirme bağlantısı yenilendi. Anketi doldurmak için tıklayın: <a href="${evaluationLink}">${evaluationLink}</a></p>`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
          lastError: null,
        });
        await manager.save(NotificationOutboxEntity, outbox);
      }
    });

    return { success: true, expiresAt: expiresAt.toISOString() };
  }
}
