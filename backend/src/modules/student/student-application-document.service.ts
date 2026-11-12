import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as path from 'path';

import {
  IStudentApplicationDocumentRepository,
  StudentApplicationDocumentRecord,
} from '../../application/ports/student-application-document-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { assertMimeType } from '../../common/files/validate-upload';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class StudentApplicationDocumentService {
  constructor(
    private readonly applicationDocumentRepository: IStudentApplicationDocumentRepository,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
  ) {}

  async uploadDocument(
    internshipId: string,
    studentId: string,
    documentTypeId: string,
    file: Express.Multer.File,
  ) {
    const internship = await this.applicationDocumentRepository.findInternship(internshipId);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      ![
        InternshipStatus.DRAFT,
        InternshipStatus.REVISION_REQUESTED,
        InternshipStatus.PENDING_COMMISSION,
      ].includes(internship.status)
    ) {
      throw new DomainException('INVALID_STATE', 'Bu aşamada evrak yüklenemez', 409);
    }

    const documentType = await this.applicationDocumentRepository.findDocumentType(documentTypeId);
    if (!documentType) {
      throw new DomainException('NOT_FOUND', 'Belge türü bulunamadı', 404);
    }

    assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png']);
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    const filename = `${randomUUID()}.${ext}`;

    const savedPath = await this.fileStorage.save(
      file.buffer,
      'application-documents',
      filename,
    );

    const existing = await this.applicationDocumentRepository.findLatestDocument(internshipId, documentTypeId);

    const now = this.dateProvider.now();
    let docEntity: StudentApplicationDocumentRecord;

    if (existing) {
      docEntity = this.applicationDocumentRepository.createDocument({
        internshipId,
        documentTypeId,
        filePath: savedPath,
        originalFilename: file.originalname,
        status: ApplicationDocumentStatus.PENDING,
        rejectionReason: null,
        versionNumber: existing.versionNumber + 1,
        uploadedAt: now,
      });
    } else {
      docEntity = this.applicationDocumentRepository.createDocument({
        internshipId,
        documentTypeId,
        filePath: savedPath,
        originalFilename: file.originalname,
        status: ApplicationDocumentStatus.PENDING,
        rejectionReason: null,
        versionNumber: 1,
        uploadedAt: now,
      });
    }

    await this.applicationDocumentRepository.saveDocument(docEntity);
    return {
      id: docEntity.id,
      filePath: docEntity.filePath,
      originalFilename: docEntity.originalFilename,
      versionNumber: docEntity.versionNumber,
      status: docEntity.status,
    };
  }

  async deleteDocument(internshipId: string, studentId: string, documentId: string) {
    const internship = await this.applicationDocumentRepository.findInternship(internshipId);
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon aşamasında evrak silinebilir',
        409,
      );
    }

    const doc = await this.applicationDocumentRepository.findDocument(documentId, internshipId);
    if (!doc) throw new DomainException('NOT_FOUND', 'Belge bulunamadı', 404);

    try {
      await this.fileStorage.delete(doc.filePath);
    } catch {
      // ignore storage delete errors
    }

    await this.applicationDocumentRepository.deleteDocument(doc.id);
    return { success: true };
  }
}
