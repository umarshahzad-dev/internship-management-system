import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { assertInternshipTransition } from '../../../domain/policies/internship-transitions';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export class WithdrawInternshipUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(internshipId: string, currentUserId: string): Promise<void> {
    await this.unitOfWork.runInTransaction(async (uow) => {
      const internship = await uow.internships.findByIdForUpdate(internshipId);
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }

      if (internship.studentId !== currentUserId) {
        throw new DomainException('FORBIDDEN', 'Only owner can withdraw');
      }

      assertInternshipTransition(
        internship.status,
        InternshipStatus.WITHDRAWN,
        'Only DRAFT, PENDING_EMPLOYER, PENDING_COMMISSION, or REVISION_REQUESTED internships can be withdrawn',
      );

      const now = this.dateProvider.now();
      const previousStatus = internship.status;
      internship.withdraw(now);

      await uow.internships.update(internship);
      await uow.employerTokens.consumeUnusedForInternship(internship.id, now);
      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          previousStatus,
          InternshipStatus.WITHDRAWN,
          'Başvuru öğrenci tarafından geri çekildi.',
          currentUserId,
          now,
        ),
      );
    });
  }
}
