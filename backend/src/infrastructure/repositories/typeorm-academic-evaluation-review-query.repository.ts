import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IAcademicEvaluationReviewQueryRepository } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmAcademicEvaluationReviewQueryRepository implements IAcademicEvaluationReviewQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluations: Repository<EmployerEvaluationEntity>,
    @Optional()
    @InjectRepository(FinalGradeEntity)
    private readonly finalGrades?: Repository<FinalGradeEntity>,
  ) { }

  findInternshipWithStudent(id: string) {
    return this.internships.findOne({ where: { id }, relations: { student: true } });
  }

  findEvaluation(internshipId: string) {
    return this.evaluations.findOne({ where: { internshipId, supersededAt: IsNull() } });
  }

  async findFinalGrade(internshipId: string) {
    if (!this.finalGrades) {
      return null;
    }
    const grade = await this.finalGrades.findOne({ where: { internshipId } });
    if (!grade) {
      return null;
    }
    return {
      id: grade.id,
      internshipId: grade.internshipId,
      finalScore: Number(grade.finalScore),
      letterGrade: grade.letterGrade,
    };
  }
}
