import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { ValidateEmployerTokenUseCase } from './validate-employer-token.use-case';

export interface DownloadEmployerEvaluationDailyLogAttachmentInput {
  logId: string;
  plainToken: string;
}

export interface DownloadEmployerEvaluationDailyLogAttachmentResult {
  storageKey: string;
  logDate: Date;
  buffer: Buffer;
}

export class DownloadEmployerEvaluationDailyLogAttachmentUseCase {
  constructor(
    private readonly validateEmployerTokenUseCase: ValidateEmployerTokenUseCase,
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(
    input: DownloadEmployerEvaluationDailyLogAttachmentInput,
  ): Promise<DownloadEmployerEvaluationDailyLogAttachmentResult> {
    const tokenContext = await this.validateEmployerTokenUseCase.execute({
      plainToken: input.plainToken,
    });
    const log = await this.dailyLogRepository.findById(input.logId);
    if (
      !log ||
      log.internshipId !== tokenContext.internshipId ||
      !log.attachmentStorageKey
    ) {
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
