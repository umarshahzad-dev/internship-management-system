import * as path from 'path';
import { IApplicationDocumentRepository } from '../../ports/application-document.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';

export interface DownloadApplicationDocumentInput {
  internshipId: string;
  documentId: string;
  userRole: string;
  userDepartmentId?: string | null;
  userId?: string;
}

export interface DownloadApplicationDocumentResult {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

export class DownloadApplicationDocumentUseCase {
  constructor(
    private readonly applicationDocumentRepository: IApplicationDocumentRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async execute(
    input: DownloadApplicationDocumentInput,
  ): Promise<DownloadApplicationDocumentResult> {
    const internship = await this.internshipRepository.findById(input.internshipId);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }

    if (input.userRole === UserRole.ADMIN) {
      // System admins may access application documents across departments.
    } else if (
      input.userRole === UserRole.ACADEMIC ||
      input.userRole === UserRole.ADMINISTRATIVE
    ) {
      if (!input.userDepartmentId || input.userDepartmentId !== internship.departmentId) {
        throw new DomainException(
          'FORBIDDEN',
          'Access denied to other department records',
        );
      }
    } else if (input.userRole === UserRole.STUDENT) {
      if (!input.userId || input.userId !== internship.studentId) {
        throw new DomainException(
          'FORBIDDEN',
          'Bu staj kaydına erişim izniniz yok',
        );
      }
    } else {
      throw new DomainException(
        'FORBIDDEN',
        'Bu belgeye erişim izniniz yok',
      );
    }

    const document = await this.applicationDocumentRepository.findById(input.documentId);
    if (!document || document.internshipId !== input.internshipId) {
      throw new DomainException('NOT_FOUND', 'Document not found');
    }

    const buffer = await this.fileStorage.get(document.filePath);
    const ext = path.extname(document.originalFilename).toLowerCase();
    const mimeType =
      ext === '.pdf'
        ? 'application/pdf'
        : ext === '.png'
          ? 'image/png'
          : ext === '.jpg' || ext === '.jpeg'
            ? 'image/jpeg'
            : 'application/octet-stream';

    return {
      buffer,
      filename: document.originalFilename,
      mimeType,
    };
  }
}
