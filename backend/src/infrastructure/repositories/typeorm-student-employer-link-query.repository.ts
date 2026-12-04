import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { IStudentEmployerLinkQueryRepository } from '../../application/ports/student-employer-link-query-repository.port';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentEmployerLinkQueryRepository implements IStudentEmployerLinkQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly tokens: Repository<EmployerTokenEntity>,
    @Optional()
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluations?: Repository<EmployerEvaluationEntity>,
  ) {}

  findInternshipWithContactDetails(internshipId: string) {
    return this.internships.findOne({
      where: { id: internshipId },
      relations: { company: true },
    });
  }

  countTokensCreatedAfter(internshipId: string, createdAfter: Date) {
    return this.tokens.count({
      where: {
        internshipId,
        createdAt: MoreThan(createdAfter),
      },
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
