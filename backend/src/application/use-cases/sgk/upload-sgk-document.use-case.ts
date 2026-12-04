import { randomUUID } from 'crypto';
import * as path from 'path';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatusHistory } from '../../../domain/entities/sgk-status-history.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { ISgkTrackingRepository } from '../../ports/sgk-tracking.repository.port';
import { ISgkStatusHistoryRepository } from '../../ports/sgk-status-history.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { ISgkDocumentUploadPersistence } from '../../ports/sgk-document-upload-persistence.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { assertMimeType } from '../../../common/files/validate-upload';
import { UploadedFileInput } from '../../types/uploaded-file.input';

export interface UploadSgkDocumentInput {
  sgkTrackingId: string;
  userId: string;
  departmentId: string;
  file: UploadedFileInput;
  activate?: boolean;
}

export interface UploadSgkDocumentResult {
  id: string;
  internshipId: string;
  status: SgkStatus;
  documentPath: string;
}

export class UploadSgkDocumentUseCase {
  constructor(
    private readonly sgkTrackingRepository: ISgkTrackingRepository,
    private readonly historyRepository: ISgkStatusHistoryRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
    private readonly documentUploadPersistence?: ISgkDocumentUploadPersistence,
  ) { }

  async execute(
    input: UploadSgkDocumentInput,
  ): Promise<UploadSgkDocumentResult> {
    const tracking = await this.sgkTrackingRepository.findById(
      input.sgkTrackingId,
    );
    if (!tracking)
      throw new DomainException('NOT_FOUND', 'SGK tracking not found');

    const internship = await this.internshipRepository.findById(
      tracking.internshipId,
    );
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found');

    if (internship.departmentId !== input.departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'User cannot manage SGK for other departments',
      );
    }

    const ext = path.extname(input.file.originalname).slice(1).toLowerCase();
    assertMimeType(input.file, ['application/pdf']);
    if (ext !== 'pdf') {
      throw new DomainException(
        'FILE_TYPE_NOT_ALLOWED',
        `File type .${ext} is not allowed`,
      );
    }

    const now = this.dateProvider.now();
    const filename = `${randomUUID()}.${ext}`;
    const savedPath = await this.fileStorage.save(
      input.file.buffer,
      'sgk-documents',
      filename,
    );

    try {
      if (this.documentUploadPersistence) {
        return await this.documentUploadPersistence.persistUpload({
          sgkTrackingId: tracking.id,
          userId: input.userId,
          departmentId: input.departmentId,
          documentPath: savedPath,
          now,
          activate: input.activate,
        });
      }

      const nextStatus = input.activate ? SgkStatus.ACTIVE : SgkStatus.SUBMITTED;
      const updatedTracking = new SgkTracking(
        tracking.id,
        tracking.internshipId,
        nextStatus,
        savedPath,
        tracking.createdAt,
        now,
      );
      const saved = await this.sgkTrackingRepository.update(updatedTracking);

      const history = new SgkStatusHistory(
        randomUUID(),
        tracking.id,
        tracking.status,
        nextStatus,
        input.userId,
        now,
      );
      await this.historyRepository.create(history);

      return {
        id: saved.id,
        internshipId: saved.internshipId,
        status: saved.status,
        documentPath: saved.documentPath!,
      };
    } catch (error) {
      if (typeof this.fileStorage.delete === 'function') {
        await this.fileStorage.delete(savedPath).catch(() => undefined);
      }
      throw error;
    }
  }
}
