import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { IStudentEmployerLinkQueryRepository } from '../../application/ports/student-employer-link-query-repository.port';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentEmployerLinkQueryRepository implements IStudentEmployerLinkQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly tokens: Repository<EmployerTokenEntity>,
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
}
