import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import {
  assertExtensionMatchesMimeType,
  assertMimeType,
} from '../../../common/files/validate-upload';
import { DailyLog } from '../../../domain/entities/daily-log.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import {
  isFutureDate,
  toInstitutionalDateOnly,
} from '../../../domain/policies/internship-date-range';
import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { UploadedFileInput } from '../../types/uploaded-file.input';

export interface CreateDailyLogInput {
  internshipId: string;
  logDate: Date;
  content: string;
  currentUserId: string;
  department?: string | null;
  attachment?: UploadedFileInput | null;
  rejectWeekends?: boolean;
}

export interface CreateDailyLogResult {
  id: string;
  internshipId: string;
  logDate: string;
  content: string;
  updatedAt: string;
  department?: string | null;
  attachmentStorageKey?: string | null;
}

export class CreateDailyLogUseCase {
  constructor(
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly dateProvider: IDateProvider,
    private readonly fileStorage?: IFileStorage,
  ) {}

  async execute(input: CreateDailyLogInput): Promise<CreateDailyLogResult> {
    const internship = await this.internshipRepository.findById(
      input.internshipId,
    );
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }

    if (internship.studentId !== input.currentUserId) {
      throw new DomainException('FORBIDDEN', 'Only owner can create logs');
    }

    if (internship.status !== InternshipStatus.ONGOING) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Logs can only be created while internship is ongoing',
      );
    }

    const inLogbookRevision =
      await this.dailyLogRepository.isInLogbookRevision?.(internship.id);
    if (inLogbookRevision) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Cannot create daily logs while internship is in logbook revision mode',
      );
    }

    const logDate = input.logDate;
    const logDay = toInstitutionalDateOnly(logDate);
    if (
      logDay < toInstitutionalDateOnly(internship.startDate) ||
      logDay > toInstitutionalDateOnly(internship.endDate)
    ) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Log date must be within internship start and end dates',
      );
    }

    const now = this.dateProvider.now();
    if (isFutureDate(logDate, now)) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Log date cannot be in the future',
      );
    }

    if (input.rejectWeekends) {
      const dayOfWeek = logDay.getUTCDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Hafta sonu günlerine staj günlüğü girilemez',
        );
      }
    }

    let attachmentStorageKey: string | null = null;
    if (input.attachment && this.fileStorage) {
      assertMimeType(input.attachment, [
        'application/pdf',
        'image/jpeg',
        'image/png',
      ]);
      const ext = assertExtensionMatchesMimeType(
        input.attachment.originalname,
        input.attachment.mimetype,
      );
      attachmentStorageKey = await this.fileStorage.save(
        input.attachment.buffer,
        'daily-logs',
        `${randomUUID()}.${ext}`,
      );
    }

    const log = new DailyLog(
      randomUUID(),
      internship.id,
      logDate,
      input.content,
      now,
      now,
      false,
      input.department ?? null,
      attachmentStorageKey,
    );

    let saved: DailyLog;
    try {
      saved = await this.dailyLogRepository.create(log);
    } catch (error) {
      if (attachmentStorageKey && this.fileStorage) {
        await this.fileStorage.delete(attachmentStorageKey).catch(() => undefined);
      }
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505'
      ) {
        throw new DomainException(
          'CONFLICT',
          'A log already exists for this date',
        );
      }
      throw error;
    }

    const result: CreateDailyLogResult = {
      id: saved.id,
      internshipId: saved.internshipId,
      logDate: saved.logDate.toISOString().slice(0, 10),
      content: saved.content,
      updatedAt: saved.updatedAt.toISOString(),
    };
    if (input.department !== undefined || input.attachment !== undefined) {
      result.department = saved.department;
      result.attachmentStorageKey = saved.attachmentStorageKey;
    }
    return result;
  }
}
