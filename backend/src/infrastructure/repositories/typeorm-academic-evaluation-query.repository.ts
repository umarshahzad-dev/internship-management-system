import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IAcademicEvaluationQueryRepository } from '../../application/ports/academic-evaluation-query-repository.port';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicEvaluationQueryRepository implements IAcademicEvaluationQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogs: Repository<DailyLogEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluations: Repository<EmployerEvaluationEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documents: Repository<ApplicationDocumentEntity>,
  ) {}

  findInternshipWithDetails(id: string) {
    return this.internships.findOne({
      where: { id },
      relations: { student: true, company: true, department: true },
    });
  }

  findInternship(id: string) {
    return this.internships.findOne({ where: { id } });
  }

  findLogs(internshipId: string) {
    return this.dailyLogs.find({
      where: { internshipId },
      order: { logDate: 'ASC' },
    });
  }

  findEvaluation(internshipId: string) {
    return this.evaluations.findOne({ where: { internshipId, supersededAt: IsNull() } });
  }

  findDocuments(internshipId: string) {
    return this.documents.find({
      where: { internshipId },
      relations: { documentType: true },
    });
  }
}
