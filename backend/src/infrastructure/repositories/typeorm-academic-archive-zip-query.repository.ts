import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IAcademicArchiveZipQueryRepository } from '../../application/ports/academic-archive-zip-query-repository.port';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicArchiveZipQueryRepository implements IAcademicArchiveZipQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documents: Repository<ApplicationDocumentEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluations: Repository<EmployerEvaluationEntity>,
  ) {}

  findInternshipWithStudentAndCompany(id: string) {
    return this.internships.findOne({
      where: { id },
      relations: { student: true, company: true },
    });
  }

  findDocuments(internshipId: string) {
    return this.documents.find({
      where: { internshipId },
      relations: { documentType: true },
    });
  }

  findEvaluation(internshipId: string) {
    return this.evaluations.findOne({ where: { internshipId, supersededAt: IsNull() } });
  }
}
