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

export interface UpdateDailyLogInput {
  logId: string;
  logDate?: Date;
  content?: string;
  department?: string | null;
  attachment?: UploadedFileInput | null;
  clearRevisionFlagsOnEdit?: boolean;
  currentUserId: string;
}

export interface UpdateDailyLogResult {
  id: string;
  internshipId: string;
  logDate: string;
  content: string;
  updatedAt: string;
  department?: string | null;
  attachmentStorageKey?: string | null;
}

export class UpdateDailyLogUseCase {
  constructor(
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly dateProvider: IDateProvider,
    private readonly fileStorage?: IFileStorage,
  ) {}

  async execute(input: UpdateDailyLogInput): Promise<UpdateDailyLogResult> {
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
      throw new DomainException('FORBIDDEN', 'Only owner can update logs');
    }

    if (internship.status !== InternshipStatus.ONGOING) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Logs can only be updated while internship is ongoing',
      );
    }

    const inLogbookRevision =
      await this.dailyLogRepository.isInLogbookRevision?.(internship.id);
    if (inLogbookRevision) {
      const flagged =
        log.revisionFlagged ||
        log.revisionRequested ||
        Boolean(await this.dailyLogRepository.isRevisionFlagged?.(log.id));
      if (!flagged) {
        throw new DomainException(
          'INVALID_STATE_TRANSITION',
          'Only revision-flagged daily logs can be updated during logbook revision',
        );
      }
      if (
        input.logDate &&
        toInstitutionalDateOnly(input.logDate).getTime() !==
          toInstitutionalDateOnly(log.logDate).getTime()
      ) {
        throw new DomainException(
          'INVALID_STATE_TRANSITION',
          'Log date cannot be changed during logbook revision',
        );
      }
    }

    const newLogDate = input.logDate ?? log.logDate;
    const newLogDay = toInstitutionalDateOnly(newLogDate);
    if (
      newLogDay < toInstitutionalDateOnly(internship.startDate) ||
      newLogDay > toInstitutionalDateOnly(internship.endDate)
    ) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Log date must be within internship start and end dates',
      );
    }

    const now = this.dateProvider.now();
    if (isFutureDate(newLogDate, now)) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Log date cannot be in the future',
      );
    }

    let attachmentStorageKey: string | null | undefined;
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

    const shouldClearRevision =
      Boolean(inLogbookRevision) ||
      (Boolean(input.clearRevisionFlagsOnEdit) &&
        (log.revisionFlagged || log.revisionRequested));

    const updated = DailyLog.update(log, {
      logDate: newLogDate,
      content: input.content ?? log.content,
      department: input.department !== undefined ? input.department : undefined,
      attachmentStorageKey,
      updatedAt: now,
      ...(shouldClearRevision
        ? { revisionFlagged: false, revisionRequested: false }
        : {}),
    });

    let saved: DailyLog;
    try {
      saved = await this.dailyLogRepository.update(updated);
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

    const result: UpdateDailyLogResult = {
      id: saved.id,
      internshipId: saved.internshipId,
      logDate: saved.logDate.toISOString().slice(0, 10),
      content: saved.content,
      updatedAt: saved.updatedAt.toISOString(),
    };
    if (
      input.department !== undefined ||
      input.attachment !== undefined ||
      input.clearRevisionFlagsOnEdit
    ) {
      result.department = saved.department;
      result.attachmentStorageKey = saved.attachmentStorageKey;
    }
    return result;
  }
}
