import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { escapeHtml } from '../../../common/utils/html-escape';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { assertInternshipTransition } from '../../../domain/policies/internship-transitions';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export interface RequestRevisionInternshipInput {
  internshipId: string;
  academicId: string;
  academicDepartmentId: string;
  reason: string;
}

export class RequestRevisionInternshipUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(input: RequestRevisionInternshipInput): Promise<void> {
    const trimmedReason = input.reason?.trim() ?? '';
    if (trimmedReason.length < 10) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Düzeltme gerekçesi en az 10 karakter olmalıdır',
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
          'Academic cannot request revision for other departments',
        );
      }

      assertInternshipTransition(
        internship.status,
        InternshipStatus.REVISION_REQUESTED,
        'Only PENDING_COMMISSION applications can request revision',
      );

      const now = this.dateProvider.now();
      const previousStatus = internship.status;
      internship.requestApplicationRevision(trimmedReason, now);

      await uow.internships.update(internship);
      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          previousStatus,
          InternshipStatus.REVISION_REQUESTED,
          trimmedReason,
          input.academicId,
          now,
        ),
      );

      const student = await uow.users.findContactById(internship.studentId);
      if (student?.email) {
        await uow.outbox.enqueue({
          recipientEmail: student.email,
          subject: 'Staj Başvurunuz İçin Düzeltme İstendi',
          body: `Staj başvurunuz için düzeltme talep edilmiştir. Başvurunuz düzenlemeye açılmıştır. Gerekçe: ${escapeHtml(trimmedReason)}`,
        });
      }
    });
  }
}
