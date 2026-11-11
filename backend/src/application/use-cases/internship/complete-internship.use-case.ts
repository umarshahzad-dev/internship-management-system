import { Injectable, Logger, Optional } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { EmployerToken } from '../../../domain/entities/employer-token.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../ports/internship-status-history.repository.port';
import { IEmployerTokenRepository } from '../../ports/employer-token.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { ITokenGenerator } from '../../ports/token-generator.port';
import { IEmailSender } from '../../ports/email-sender.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IInternshipCompletionPersistence } from '../../ports/internship-completion-persistence.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';

export interface CompleteInternshipResult {
  token: string;
  expiresAt: Date;
  status: InternshipStatus;
}

@Injectable()
export class CompleteInternshipUseCase {
  private readonly logger = new Logger(CompleteInternshipUseCase.name);

  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly historyRepository: IInternshipStatusHistoryRepository,
    private readonly employerTokenRepository: IEmployerTokenRepository,
    private readonly companyRepository: ICompanyRepository,
    private readonly tokenGenerator: ITokenGenerator,
    private readonly emailSender: IEmailSender,
    private readonly config: IConfigProvider,
    private readonly dateProvider: IDateProvider,
    @Optional()
    private readonly completionPersistence?: IInternshipCompletionPersistence,
  ) {}

  async execute(
    internshipId: string,
    currentUserId: string,
  ): Promise<CompleteInternshipResult> {
    const internship = await this.internshipRepository.findById(internshipId);
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    if (internship.studentId !== currentUserId)
      throw new DomainException('FORBIDDEN', 'Access denied', 403);

    const oldStatus = internship.status;
    const now = this.dateProvider.now();

    // Advance state to PENDING_EVALUATION
    internship.completeOngoing(now);

    // Generate Employer Evaluation Token (15 Days Expiry)
    const plainToken = this.tokenGenerator.generateRandomToken(32);
    const tokenHash = createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

    const company = await this.companyRepository.findById(internship.companyId);
    const frontendUrls = await this.config.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5173',
    );
    const evaluationLink = `${frontendUrls.split(',')[0].trim()}/employer/evaluate/${plainToken}`;

    if (this.completionPersistence) {
      const supervisorEmail = internship.supervisor?.email?.trim() || null;
      await this.completionPersistence.persistTransaction({
        internship,
        previousStatus: oldStatus,
        currentUserId,
        now,
        tokenHash,
        expiresAt,
        supervisorEmail,
        companyContactEmail: company?.contactEmail,
        evaluationLink,
      });
    } else {
      // Fallback path when dataSource is not injected
      await this.internshipRepository.update(internship);
      const history = new InternshipStatusHistory(
        randomUUID(),
        internship.id,
        oldStatus,
        internship.status,
        null,
        currentUserId,
        now,
      );
      await this.historyRepository.create(history);

      const token = new EmployerToken(
        tokenHash,
        internship.id,
        EmployerTokenType.EVALUATION,
        expiresAt,
        false,
        null,
        now,
      );
      await this.employerTokenRepository.create(token);

      const targetEmail =
        internship.supervisor?.email?.trim() || company?.contactEmail;
      if (targetEmail) {
        await this.emailSender.send({
          to: targetEmail,
          subject: 'Öğrenci Staj Değerlendirme Anketi',
          html: `<p>Öğrencinin staj süreci tamamlanmıştır. Değerlendirme anketini doldurmak için tıklayın: <a href="${evaluationLink}">${evaluationLink}</a></p>`,
        });
      }
    }

    this.logger.log(
      `Employer evaluation token generated: ${plainToken} (expires: ${expiresAt.toISOString()})`,
    );

    return {
      token: plainToken,
      expiresAt,
      status: internship.status,
    };
  }
}
