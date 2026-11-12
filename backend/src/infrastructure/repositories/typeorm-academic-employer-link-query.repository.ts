import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { IAcademicEmployerLinkQueryRepository } from '../../application/ports/academic-employer-link-query-repository.port';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicEmployerLinkQueryRepository implements IAcademicEmployerLinkQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly tokens: Repository<EmployerTokenEntity>,
  ) {}

  findInternshipWithCompany(id: string) {
    return this.internships.findOne({ where: { id }, relations: { company: true } });
  }

  countTokensCreatedOnOrAfter(internshipId: string, createdAt: Date) {
    return this.tokens.count({
      where: { internshipId, createdAt: MoreThanOrEqual(createdAt) },
    });
  }
}
