import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';

export interface DownloadDailyLogAttachmentInput {
  logId: string;
  currentUserId: string;
  currentUserRole: string;
  currentUserDepartmentId: string | null;
}

export interface DownloadDailyLogAttachmentResult {
  storageKey: string;
  logDate: Date;
  buffer: Buffer;
}

export class DownloadDailyLogAttachmentUseCase {
  constructor(
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(
    input: DownloadDailyLogAttachmentInput,
  ): Promise<DownloadDailyLogAttachmentResult> {
    const log = await this.dailyLogRepository.findById(input.logId);
    if (!log || !log.attachmentStorageKey) {
      throw new DomainException('NOT_FOUND', 'Ek dosya bulunamadı');
    }

    const internship = await this.internshipRepository.findById(log.internshipId);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }

    if (input.currentUserRole === UserRole.ADMIN) {
      // Admin may inspect attachments across departments.
    } else if (input.currentUserRole === UserRole.STUDENT) {
      if (internship.studentId !== input.currentUserId) {
        throw new DomainException('FORBIDDEN', 'Bu ek dosyaya erişim yetkiniz yok');
      }
    } else if (
      input.currentUserRole === UserRole.ACADEMIC ||
      input.currentUserRole === UserRole.ADMINISTRATIVE
    ) {
      if (
        !input.currentUserDepartmentId ||
        internship.departmentId !== input.currentUserDepartmentId
      ) {
        throw new DomainException('FORBIDDEN', 'Bu ek dosyaya erişim yetkiniz yok');
      }
    } else {
      throw new DomainException('FORBIDDEN', 'Bu ek dosyaya erişim yetkiniz yok');
    }

    const buffer = await this.fileStorage.get(log.attachmentStorageKey);
    return {
      storageKey: log.attachmentStorageKey,
      logDate: log.logDate,
      buffer,
    };
  }
}
