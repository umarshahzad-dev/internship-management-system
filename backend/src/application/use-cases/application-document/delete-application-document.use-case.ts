import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { IApplicationDocumentRepository } from '../../ports/application-document.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';

export interface DeleteApplicationDocumentInput {
  internshipId: string;
  documentId: string;
  currentUserId: string;
}

export class DeleteApplicationDocumentUseCase {
  constructor(
    private readonly applicationDocumentRepository: IApplicationDocumentRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(input: DeleteApplicationDocumentInput): Promise<void> {
    const internship = await this.internshipRepository.findById(
      input.internshipId,
    );
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj bulunamadı');
    }
    if (internship.studentId !== input.currentUserId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi');
    }

    if (
      (internship.status !== InternshipStatus.DRAFT &&
        internship.status !== InternshipStatus.REVISION_REQUESTED) ||
      internship.locked
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon aşamasında evrak silinebilir',
      );
    }

    const doc = await this.applicationDocumentRepository.findById(
      input.documentId,
    );
    if (!doc || doc.internshipId !== input.internshipId) {
      throw new DomainException('NOT_FOUND', 'Belge bulunamadı');
    }

    await this.fileStorage.delete(doc.filePath).catch(() => undefined);
    await this.applicationDocumentRepository.delete(doc.id);
  }
}
