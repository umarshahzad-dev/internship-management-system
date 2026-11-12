import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';

import { DomainException } from '../../common/exceptions/domain.exception';
import { IStudentEmployerLinkPersistence } from '../../application/ports/student-employer-link-persistence.port';
import { IStudentEmployerLinkQueryRepository } from '../../application/ports/student-employer-link-query-repository.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class StudentEmployerLinkService {
  private readonly logger = new Logger('StudentService');

  constructor(
    private readonly employerLinkQueryRepository: IStudentEmployerLinkQueryRepository,
    private readonly tokenGenerator: ITokenGenerator,
    private readonly dateProvider: IDateProvider,
    private readonly configProvider: IConfigProvider,
    private readonly employerLinkPersistence: IStudentEmployerLinkPersistence,
  ) {}

  async resendEmployerLink(internshipId: string, studentId: string) {
    const internship = await this.employerLinkQueryRepository.findInternshipWithContactDetails(internshipId);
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
    const tokensInLastHour = await this.employerLinkQueryRepository.countTokensCreatedAfter(
      internshipId,
      oneHourAgo,
    );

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

    const supervisorEmail = internship.supervisorEmail?.trim() || internship.supervisor?.email?.trim() || null;
    if (!supervisorEmail && internship.company?.contactEmail) {
      this.logger.warn(
        `Supervisor email missing for internship ${internship.id}. Falling back to company.contactEmail: ${internship.company.contactEmail}`,
      );
    }
    const targetEmail = supervisorEmail || internship.company?.contactEmail;

    await this.employerLinkPersistence.saveRenewal({
      internshipId,
      tokenHash,
      createdAt: now,
      expiresAt,
      recipientEmail: targetEmail,
      evaluationLink,
    });

    return { success: true, expiresAt: expiresAt.toISOString() };
  }
}
