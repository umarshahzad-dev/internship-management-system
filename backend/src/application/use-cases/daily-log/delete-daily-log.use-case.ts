import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';

export interface DeleteDailyLogInput {
  logId: string;
  currentUserId: string;
}

export class DeleteDailyLogUseCase {
  constructor(
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(input: DeleteDailyLogInput): Promise<void> {
    const log = await this.dailyLogRepository.findById(input.logId);
    if (!log) {
      throw new DomainException('NOT_FOUND', 'Daily log not found');
    }

    const internship = await this.internshipRepository.findById(
      log.internshipId,
    );
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }

    if (internship.studentId !== input.currentUserId) {
      throw new DomainException('FORBIDDEN', 'Only owner can delete logs');
    }

    if (internship.status !== InternshipStatus.ONGOING) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca aktif staj esnasında kayıt silinebilir',
      );
    }

    const inLogbookRevision =
      await this.dailyLogRepository.isInLogbookRevision?.(internship.id);
    if (inLogbookRevision) {
      throw new DomainException(
        'INVALID_STATE',
        'Defter revizyonu aşamasında günlük kayıtlar silinemez',
      );
    }

    if (log.attachmentStorageKey) {
      await this.fileStorage
        .delete(log.attachmentStorageKey)
        .catch(() => undefined);
    }

    await this.dailyLogRepository.delete(log.id);
  }
}
