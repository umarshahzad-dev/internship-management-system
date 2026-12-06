import { Injectable } from '@nestjs/common';
import { DeleteApplicationDocumentUseCase } from '../../application/use-cases/application-document/delete-application-document.use-case';
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';

@Injectable()
export class StudentApplicationDocumentService {
  constructor(
    private readonly uploadApplicationDocumentUseCase: UploadApplicationDocumentUseCase,
    private readonly deleteApplicationDocumentUseCase: DeleteApplicationDocumentUseCase,
  ) {}

  async uploadDocument(
    internshipId: string,
    studentId: string,
    documentTypeId: string,
    file: Express.Multer.File,
  ) {
    return this.uploadApplicationDocumentUseCase.execute({
      userId: studentId,
      internshipId,
      documentTypeId,
      file,
    });
  }

  async deleteDocument(
    internshipId: string,
    studentId: string,
    documentId: string,
  ) {
    await this.deleteApplicationDocumentUseCase.execute({
      internshipId,
      documentId,
      currentUserId: studentId,
    });
    return { success: true };
  }
}
