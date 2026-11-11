import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import * as path from 'path';

import { DomainException } from '../../common/exceptions/domain.exception';
import { assertMimeType } from '../../common/files/validate-upload';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';

@Injectable()
export class StudentApplicationDocumentService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(DocumentTypeEntity)
    private readonly docTypeRepo: Repository<DocumentTypeEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly appDocRepo: Repository<ApplicationDocumentEntity>,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
  ) {}

  async uploadDocument(
    internshipId: string,
    studentId: string,
    documentTypeId: string,
    file: Express.Multer.File,
  ) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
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

    const documentType = await this.docTypeRepo.findOne({
      where: { id: documentTypeId },
    });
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

    const existing = await this.appDocRepo.findOne({
      where: { internshipId, documentTypeId },
      order: { versionNumber: 'DESC' },
    });

    const now = this.dateProvider.now();
    let docEntity: ApplicationDocumentEntity;

    if (existing) {
      docEntity = this.appDocRepo.create({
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
      docEntity = this.appDocRepo.create({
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

    await this.appDocRepo.save(docEntity);
    return {
      id: docEntity.id,
      filePath: docEntity.filePath,
      originalFilename: docEntity.originalFilename,
      versionNumber: docEntity.versionNumber,
      status: docEntity.status,
    };
  }

  async deleteDocument(internshipId: string, studentId: string, documentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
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

    const doc = await this.appDocRepo.findOne({
      where: { id: documentId, internshipId },
    });
    if (!doc) throw new DomainException('NOT_FOUND', 'Belge bulunamadı', 404);

    try {
      await this.fileStorage.delete(doc.filePath);
    } catch {
      // ignore storage delete errors
    }

    await this.appDocRepo.delete({ id: doc.id });
    return { success: true };
  }
}
