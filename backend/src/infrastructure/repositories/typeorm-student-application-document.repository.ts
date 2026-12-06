import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IStudentApplicationDocumentRepository, NewStudentApplicationDocument, StudentApplicationDocumentRecord } from '../../application/ports/student-application-document-repository.port';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentApplicationDocumentRepository implements IStudentApplicationDocumentRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(DocumentTypeEntity) private readonly documentTypes: Repository<DocumentTypeEntity>,
    @InjectRepository(ApplicationDocumentEntity) private readonly documents: Repository<ApplicationDocumentEntity>,
  ) {}

  findInternship(id: string) {
    return this.internships.findOne({ where: { id } });
  }

  findDocumentType(id: string) {
    return this.documentTypes.findOne({ where: { id } });
  }

  findLatestDocument(internshipId: string, documentTypeId: string) {
    return this.documents.findOne({
      where: { internshipId, documentTypeId },
      order: { versionNumber: 'DESC' },
    });
  }

  createDocument(data: NewStudentApplicationDocument): StudentApplicationDocumentRecord {
    return this.documents.create(data);
  }

  saveDocument(document: StudentApplicationDocumentRecord) {
    return this.documents.save(document as ApplicationDocumentEntity);
  }

  findDocument(id: string, internshipId: string) {
    return this.documents.findOne({ where: { id, internshipId } });
  }

  async deleteDocument(id: string): Promise<void> {
    await this.documents.delete({ id });
  }
}
