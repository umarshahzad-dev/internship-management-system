import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IAcademicManualEvaluationQueryRepository } from '../../application/ports/academic-manual-evaluation-query-repository.port';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicManualEvaluationQueryRepository implements IAcademicManualEvaluationQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
  ) {}

  findInternshipWithCompany(id: string) {
    return this.internships.findOne({ where: { id }, relations: { company: true } });
  }
}
