import { randomUUID } from 'crypto';
import * as path from 'path';
import { IDocumentTypeRepository } from '../../ports/document-type.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DocumentType } from '../../../domain/entities/document-type.entity';
import { assertExtensionMatchesMimeType, assertMimeType } from '../../../common/files/validate-upload';
import { UploadedFileInput } from '../../types/uploaded-file.input';

export class UploadTemplateUseCase {
  constructor(
    private readonly documentTypeRepository: IDocumentTypeRepository,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(
    documentTypeId: string,
    file: UploadedFileInput,
    departmentId: string,
  ): Promise<{ templatePath: string }> {
    const existing = await this.documentTypeRepository.findById(documentTypeId);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Document type not found');
    }

    if (existing.departmentId !== departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Cannot upload template for another department',
      );
    }

    // Validate file extension against allowed types
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
    if (!existing.allowedFileTypes.includes(ext)) {
      throw new DomainException(
        'FILE_TYPE_NOT_ALLOWED',
        `File type .${ext} is not allowed`,
      );
    }
    assertExtensionMatchesMimeType(file.originalname, file.mimetype);

    const filename = `${randomUUID()}.${ext}`;
    const savedPath = await this.fileStorage.save(
      file.buffer,
      'templates',
      filename,
    );

    const now = this.dateProvider.now();
    const updated = DocumentType.update(existing, {
      templatePath: savedPath,
      updatedAt: now,
    });

    await this.documentTypeRepository.update(updated);

    return { templatePath: savedPath };
  }
}
