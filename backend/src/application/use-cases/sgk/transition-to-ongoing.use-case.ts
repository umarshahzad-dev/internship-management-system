import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export interface TransitionToOngoingInput {
  internshipId: string;
  userId: string;
  departmentId: string;
}

export class TransitionToOngoingUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(input: TransitionToOngoingInput): Promise<void> {
    await this.unitOfWork.runInTransaction(async (uow) => {
      const internship = await uow.internships.findByIdForUpdate(
        input.internshipId,
      );
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }

      if (internship.departmentId !== input.departmentId) {
        throw new DomainException(
          'FORBIDDEN',
          'User cannot manage internships of other departments',
        );
      }

      if (internship.status === InternshipStatus.ONGOING) {
        return;
      }
      if (internship.status !== InternshipStatus.APPROVED_PENDING_SGK) {
        throw new DomainException(
          'INVALID_STATE_TRANSITION',
          'Only approved internships pending SGK can transition to ongoing',
        );
      }

      const sgk = await uow.sgkTracking.findByInternship(input.internshipId);
      if (!sgk || sgk.status !== SgkStatus.ACTIVE) {
        throw new DomainException(
          'SGK_NOT_ACTIVE',
          'SGK status must be ACTIVE before starting internship',
        );
      }

      const now = this.dateProvider.now();
      const previousStatus = internship.status;
      internship.startOngoing(now);
      await uow.internships.update(internship);

      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          previousStatus,
          InternshipStatus.ONGOING,
          null,
          input.userId,
          now,
        ),
      );
    });
  }
}
