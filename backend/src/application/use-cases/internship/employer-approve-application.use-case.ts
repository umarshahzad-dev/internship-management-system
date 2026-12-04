import { createHash, randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Company } from '../../../domain/entities/company.entity';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export interface EmployerApproveInput {
  token: string;
  ipAddress: string;
  sgkNumber?: string;
  iban?: string;
}

export class EmployerApproveApplicationUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(input: EmployerApproveInput): Promise<void> {
    const tokenHash = createHash('sha256').update(input.token).digest('hex');

    await this.unitOfWork.runInTransaction(async (uow) => {
      const token =
        await uow.employerTokens.findByTokenHashForUpdate(tokenHash);
      const now = this.dateProvider.now();

      if (
        !token ||
        token.isUsed ||
        token.isExpired(now) ||
        token.type !== EmployerTokenType.APPLICATION_APPROVAL
      ) {
        throw new DomainException('UNAUTHORIZED', 'Invalid or expired token');
      }

      const internship = await uow.internships.findByIdForUpdate(
        token.internshipId,
      );
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }

      const previousStatus = internship.status;
      internship.employerApprove(input.ipAddress, now);
      await uow.internships.update(internship);

      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          previousStatus,
          InternshipStatus.PENDING_COMMISSION,
          null,
          null,
          now,
        ),
      );

      if (input.sgkNumber || input.iban) {
        const company = await uow.companies.findByIdForUpdate(
          internship.companyId,
        );
        if (company) {
          const updatedCompany = new Company(
            company.id,
            company.name,
            company.taxNumber,
            input.sgkNumber && !company.sgkNumber
              ? input.sgkNumber
              : company.sgkNumber,
            input.iban && !company.iban ? input.iban : company.iban,
            company.city,
            company.industry,
            company.address,
            company.website,
            company.contactPerson,
            company.contactEmail,
            company.contactPhone,
            company.isVerified,
            company.isActive,
            company.createdAt,
            now,
          );
          await uow.companies.update(updatedCompany);
        }
      }

      await uow.employerTokens.consumeByTokenHash(token.tokenHash, now);
    });
  }
}
