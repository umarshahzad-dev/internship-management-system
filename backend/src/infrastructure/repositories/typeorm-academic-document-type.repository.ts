import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AcademicDocumentTypeRecord,
  IAcademicDocumentTypeRepository,
  NewAcademicDocumentType,
} from '../../application/ports/academic-document-type-repository.port';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';

@Injectable()
export class TypeOrmAcademicDocumentTypeRepository implements IAcademicDocumentTypeRepository {
  constructor(
    @InjectRepository(DocumentTypeEntity)
    private readonly documentTypes: Repository<DocumentTypeEntity>,
  ) {}

  findByDepartment(departmentId: string): Promise<AcademicDocumentTypeRecord[]> {
    return this.documentTypes.find({
      where: { departmentId },
      order: { displayOrder: 'ASC', name: 'ASC' },
    });
  }

  create(record: NewAcademicDocumentType): AcademicDocumentTypeRecord {
    return this.documentTypes.create(record);
  }

  findByIdAndDepartment(
    id: string,
    departmentId: string,
  ): Promise<AcademicDocumentTypeRecord | null> {
    return this.documentTypes.findOne({ where: { id, departmentId } });
  }

  save(record: AcademicDocumentTypeRecord): Promise<AcademicDocumentTypeRecord> {
    return this.documentTypes.save(record as DocumentTypeEntity);
  }

  async deleteById(id: string): Promise<void> {
    await this.documentTypes.delete({ id });
  }
}
