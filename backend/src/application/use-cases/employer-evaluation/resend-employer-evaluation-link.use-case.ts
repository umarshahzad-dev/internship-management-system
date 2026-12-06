import { createHash } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { escapeHtml } from '../../../common/utils/html-escape';
import { EmployerToken } from '../../../domain/entities/employer-token.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { ITokenGenerator } from '../../ports/token-generator.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export type ResendEmployerEvaluationLinkActor =
  | { role: 'ACADEMIC'; departmentId: string }
  | { role: 'STUDENT'; studentId: string };

export interface ResendEmployerEvaluationLinkInput {
  internshipId: string;
  actor: ResendEmployerEvaluationLinkActor;
}

export interface ResendEmployerEvaluationLinkResult {
  expiresAt: string;
}

const MAX_LINKS_PER_HOUR = 3;
const LINK_TTL_MS = 15 * 24 * 60 * 60 * 1000;

export class ResendEmployerEvaluationLinkUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly tokenGenerator: ITokenGenerator,
    private readonly configProvider: IConfigProvider,
    private readonly dateProvider: IDateProvider,
    private readonly logger: IApplicationLogger,
  ) {}

  async execute(
    input: ResendEmployerEvaluationLinkInput,
  ): Promise<ResendEmployerEvaluationLinkResult> {
    return this.unitOfWork.runInTransaction(async (uow) => {
      const internship = await uow.internships.findByIdForUpdate(
        input.internshipId,
      );
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }

      if (input.actor.role === 'ACADEMIC') {
        if (internship.departmentId !== input.actor.departmentId) {
          throw new DomainException(
            'FORBIDDEN',
            'Access denied to other department records',
          );
        }
      } else if (internship.studentId !== input.actor.studentId) {
        throw new DomainException('FORBIDDEN', 'Erişim reddedildi');
      }

      if (internship.status !== InternshipStatus.PENDING_EVALUATION) {
        throw new DomainException(
          'INVALID_STATE',
          'Değerlendirme bağlantısı yalnızca işveren değerlendirmesi bekleyen (PENDING_EVALUATION) stajlar için gönderilebilir',
        );
      }

      const activeEvaluation =
        await uow.employerEvaluations.findActiveByInternship(internship.id);
      if (activeEvaluation) {
        throw new DomainException(
          'INVALID_STATE',
          'Aktif işveren değerlendirmesi bulunan stajlar için yeni değerlendirme bağlantısı gönderilemez',
        );
      }

      const now = this.dateProvider.now();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const recentCount =
        (await uow.employerTokens.countCreatedOnOrAfter?.(
          internship.id,
          oneHourAgo,
        )) ?? 0;

      if (recentCount >= MAX_LINKS_PER_HOUR) {
        throw new DomainException(
          'TOO_MANY_REQUESTS',
          'Bu staj için saatlik değerlendirme linki gönderme sınırına (3) ulaşıldı.',
        );
      }

      const plainToken = this.tokenGenerator.generateRandomToken(32);
      const tokenHash = createHash('sha256').update(plainToken).digest('hex');
      const expiresAt = new Date(now.getTime() + LINK_TTL_MS);

      await uow.employerTokens.consumeUnusedForInternship(internship.id, now);
      await uow.employerTokens.create?.(
        new EmployerToken(
          tokenHash,
          internship.id,
          EmployerTokenType.EVALUATION,
          expiresAt,
          false,
          null,
          now,
        ),
      );

      const frontendUrls = await this.configProvider.get<string>(
        'FRONTEND_URLS',
        'http://localhost:5173',
      );
      const frontendBase = frontendUrls.split(',')[0].trim();
      const evaluationLink = `${frontendBase}/employer/evaluate/${plainToken}`;

      const contactEmails = await uow.internships.findContactEmails?.(
        internship.id,
        internship.companyId,
      );
      const supervisorEmail =
        contactEmails?.supervisorEmail?.trim() ||
        internship.supervisor?.email?.trim() ||
        null;
      const companyEmail =
        contactEmails?.companyContactEmail ??
        (await uow.companies.findContactEmail?.(internship.companyId)) ??
        null;
      if (!supervisorEmail && companyEmail) {
        this.logger.warn(
          ResendEmployerEvaluationLinkUseCase.name,
          'Supervisor email missing; falling back to company contactEmail',
          { internshipId: internship.id },
        );
      }
      const recipientEmail = supervisorEmail || companyEmail || null;

      if (recipientEmail) {
        await uow.outbox.enqueue({
          recipientEmail,
          subject:
            input.actor.role === 'ACADEMIC'
              ? 'Stajyer Değerlendirme Formu (Yeniden Gönderildi)'
              : 'Öğrenci Staj Değerlendirme Anketi (Yenilenen Bağlantı)',
          body: `<p>Sayın yetkili, stajyer değerlendirme bağlantınız: <a href="${escapeHtml(evaluationLink)}">${escapeHtml(evaluationLink)}</a></p>`,
        });
      }

      return { expiresAt: expiresAt.toISOString() };
    });
  }
}
