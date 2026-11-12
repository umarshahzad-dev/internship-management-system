import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IAcademicApplicationReviewQueryRepository } from '../../application/ports/academic-application-review-query-repository.port';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicApplicationReviewQueryRepository implements IAcademicApplicationReviewQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
  ) {}

  findInternshipWithStudentAndCompany(id: string) {
    return this.internships.findOne({ where: { id }, relations: { student: true, company: true } });
  }

  findInternshipWithStudent(id: string) {
    return this.internships.findOne({ where: { id }, relations: { student: true } });
  }
}
