import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IStudentInternshipSubmissionQueryRepository } from '../../application/ports/student-internship-submission-query-repository.port';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { DepartmentEntity } from '../database/entities/department.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentInternshipSubmissionQueryRepository implements IStudentInternshipSubmissionQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(DocumentTypeEntity) private readonly documentTypes: Repository<DocumentTypeEntity>,
    @InjectRepository(ApplicationDocumentEntity) private readonly documents: Repository<ApplicationDocumentEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(DepartmentEntity) private readonly departments: Repository<DepartmentEntity>,
  ) {}

  findInternship(id: string) {
    return this.internships.findOne({ where: { id } });
  }

  findRequiredDocumentTypes(departmentId: string) {
    return this.documentTypes.find({
      where: {
        departmentId,
        source: DocumentSource.EXTERNAL_UPLOAD,
        isRequired: true,
      },
    });
  }

  findUploadedDocuments(internshipId: string) {
    return this.documents.find({ where: { internshipId } });
  }

  findHolidays(departmentId: string) {
    return this.holidays.find({
      where: [{ departmentId }, { departmentId: IsNull() }],
    });
  }

  findDepartmentRules(departmentId: string) {
    return this.departments.findOne({ where: { id: departmentId } });
  }
}
