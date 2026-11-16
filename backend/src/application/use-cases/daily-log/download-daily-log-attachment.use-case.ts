import { DomainException } from '../../../common/exceptions/domain.exception';
import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';

export interface DownloadDailyLogAttachmentResult {
  storageKey: string;
  logDate: Date;
  buffer: Buffer;
}

export class DownloadDailyLogAttachmentUseCase {
  constructor(
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(logId: string): Promise<DownloadDailyLogAttachmentResult> {
    const log = await this.dailyLogRepository.findById(logId);
    if (!log || !log.attachmentStorageKey) {
      throw new DomainException('NOT_FOUND', 'Ek dosya bulunamadı', 404);
    }

    const buffer = await this.fileStorage.get(log.attachmentStorageKey);
    return {
      storageKey: log.attachmentStorageKey,
      logDate: log.logDate,
      buffer,
    };
  }
}
