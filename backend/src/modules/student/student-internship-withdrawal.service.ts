import { Injectable } from '@nestjs/common';
import { IStudentInternshipWithdrawalRepository } from '../../application/ports/student-internship-withdrawal-repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class StudentInternshipWithdrawalService {
  constructor(
    private readonly withdrawalRepository: IStudentInternshipWithdrawalRepository,
    private readonly dateProvider: IDateProvider,
  ) {}

  async withdrawInternship(internshipId: string, studentId: string) {
    const internship = await this.withdrawalRepository.findInternship(internshipId);
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.PENDING_COMMISSION
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya komisyon onayındaki başvurular geri çekilebilir',
        409,
      );
    }

    const oldStatus = internship.status;
    const now = this.dateProvider.now();

    await this.withdrawalRepository.saveWithdrawal(internship, {
      internshipId: internship.id,
      fromStatus: oldStatus,
      toStatus: InternshipStatus.CANCELLED,
      reason: 'Başvuru öğrenci tarafından geri çekildi.',
      changedBy: studentId,
      changedAt: now,
    });

    return { success: true, status: InternshipStatus.CANCELLED };
  }
}
