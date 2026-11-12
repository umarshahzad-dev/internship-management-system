import { Injectable, Logger } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';

import { IAcademicEmployerLinkPersistence } from '../../application/ports/academic-employer-link-persistence.port';
import { IAcademicEmployerLinkQueryRepository } from '../../application/ports/academic-employer-link-query-repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';

@Injectable()
export class AcademicEmployerLinkService {
  private readonly logger = new Logger('AcademicService');

  constructor(
    private readonly employerLinkQueryRepository: IAcademicEmployerLinkQueryRepository,
    private readonly employerLinkPersistence: IAcademicEmployerLinkPersistence,
    private readonly dateProvider: IDateProvider,
  ) {}

  async resendEmployerLink(
    id: string,
    departmentId: string,
  ): Promise<{ success: boolean; message: string }> {
    const internship = await this.employerLinkQueryRepository.findInternshipWithCompany(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const now = this.dateProvider.now();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    // Rate-limit: 3 per internship per hour
    const recentTokensCount = await this.employerLinkQueryRepository.countTokensCreatedOnOrAfter(id, oneHourAgo);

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

    await this.employerLinkPersistence.saveRenewal({
      internshipId: id,
      tokenHash,
      plainToken,
      createdAt: now,
      expiresAt,
      recipientEmail: targetEmail,
    });

    return { success: true, message: 'İşveren değerlendirme bağlantısı başarıyla yeniden gönderildi.' };
  }
}
