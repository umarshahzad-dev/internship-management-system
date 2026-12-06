import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { IAcademicEmployerLinkQueryRepository } from '../../application/ports/academic-employer-link-query-repository.port';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicEmployerLinkQueryRepository implements IAcademicEmployerLinkQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly tokens: Repository<EmployerTokenEntity>,
    @Optional()
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluations?: Repository<EmployerEvaluationEntity>,
  ) {}

  findInternshipWithCompany(id: string) {
    return this.internships.findOne({ where: { id }, relations: { company: true } });
  }

  countTokensCreatedOnOrAfter(internshipId: string, createdAt: Date) {
    return this.tokens.count({
      where: { internshipId, createdAt: MoreThanOrEqual(createdAt) },
    });
  }

  async hasActiveEvaluation(internshipId: string): Promise<boolean> {
    if (!this.evaluations) {
      return false;
    }
    const count = await this.evaluations.count({
      where: { internshipId, supersededAt: IsNull() },
    });
    return count > 0;
  }
}
