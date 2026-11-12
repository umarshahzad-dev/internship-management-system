import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IAcademicEvaluationReviewQueryRepository } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicEvaluationReviewQueryRepository implements IAcademicEvaluationReviewQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluations: Repository<EmployerEvaluationEntity>,
  ) {}

  findInternshipWithStudent(id: string) {
    return this.internships.findOne({ where: { id }, relations: { student: true } });
  }

  findEvaluation(internshipId: string) {
    return this.evaluations.findOne({ where: { internshipId } });
  }
}
