import { IDocumentTypeRepository } from '../../ports/document-type.repository.port';
import { DomainException } from '../../../common/exceptions/domain.exception';

export class DeleteDocumentTypeUseCase {
  constructor(
    private readonly documentTypeRepository: IDocumentTypeRepository,
  ) {}

  async execute(documentTypeId: string, departmentId: string): Promise<void> {
    const existing = await this.documentTypeRepository.findById(documentTypeId);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Document type not found');
    }
    if (existing.departmentId !== departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Cannot delete document type of another department',
      );
    }
    await this.documentTypeRepository.delete(documentTypeId);
  }
}
