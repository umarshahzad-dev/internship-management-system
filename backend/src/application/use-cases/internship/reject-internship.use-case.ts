import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { escapeHtml } from '../../../common/utils/html-escape';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { assertInternshipTransition } from '../../../domain/policies/internship-transitions';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export interface RejectInternshipInput {
  internshipId: string;
  academicId: string;
  academicDepartmentId: string;
  reason: string;
}

export class RejectInternshipUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(input: RejectInternshipInput): Promise<void> {
    const trimmedReason = input.reason?.trim() ?? '';
    if (trimmedReason.length < 10) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Reddetme gerekçesi en az 10 karakter olmalıdır',
      );
    }

    await this.unitOfWork.runInTransaction(async (uow) => {
      const internship = await uow.internships.findByIdForUpdate(
        input.internshipId,
      );
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }
      if (internship.departmentId !== input.academicDepartmentId) {
        throw new DomainException(
          'FORBIDDEN',
          'Academic cannot reject internships for other departments',
        );
      }

      assertInternshipTransition(
        internship.status,
        InternshipStatus.REJECTED,
        'Only PENDING_COMMISSION applications can be rejected',
      );

      const now = this.dateProvider.now();
      const previousStatus = internship.status;
      internship.commissionReject(trimmedReason, now);

      await uow.internships.update(internship);
      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          previousStatus,
          InternshipStatus.REJECTED,
          trimmedReason,
          input.academicId,
          now,
        ),
      );

      const student = await uow.users.findContactById(internship.studentId);
      if (student?.email) {
        await uow.outbox.enqueue({
          recipientEmail: student.email,
          subject: 'Staj Başvurunuz Reddedildi',
          body: `Staj başvurunuz Staj Komisyonu tarafından reddedilmiştir. Gerekçe: ${escapeHtml(trimmedReason)}`,
        });
      }
    });
  }
}
