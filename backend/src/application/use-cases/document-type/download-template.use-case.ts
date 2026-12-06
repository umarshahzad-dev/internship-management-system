import { IDocumentTypeRepository } from '../../ports/document-type.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { DomainException } from '../../../common/exceptions/domain.exception';

export class DownloadTemplateUseCase {
  constructor(
    private readonly documentTypeRepository: IDocumentTypeRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(documentTypeId: string, departmentId: string): Promise<Buffer> {
    const docType = await this.documentTypeRepository.findById(documentTypeId);
    if (!docType) {
      throw new DomainException('NOT_FOUND', 'Template not found');
    }
    if (docType.departmentId != null && docType.departmentId !== departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Cannot access template of another department',
      );
    }
    if (!docType.templatePath) {
      throw new DomainException('NOT_FOUND', 'Template not found');
    }
    return this.fileStorage.get(docType.templatePath);
  }
}
