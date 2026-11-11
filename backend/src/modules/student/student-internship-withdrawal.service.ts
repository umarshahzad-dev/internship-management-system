import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { randomUUID } from 'crypto';

@Injectable()
export class StudentInternshipWithdrawalService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    private readonly dateProvider: IDateProvider,
  ) {}

  async withdrawInternship(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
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

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.CANCELLED;
      internship.locked = true;
      await manager.save(InternshipEntity, internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: oldStatus,
        toStatus: InternshipStatus.CANCELLED,
        reason: 'Başvuru öğrenci tarafından geri çekildi.',
        changedBy: studentId,
        changedAt: now,
      });
      await manager.save(InternshipStatusHistoryEntity, history);
    });

    return { success: true, status: InternshipStatus.CANCELLED };
  }
}
