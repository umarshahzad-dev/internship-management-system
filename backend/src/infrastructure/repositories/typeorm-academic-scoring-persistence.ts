import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, IsNull } from 'typeorm';
import {
  IAcademicScoringPersistence,
  PersistAcademicScoringInput,
  PersistAcademicScoringResult,
} from '../../application/ports/academic-scoring-persistence.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

@Injectable()
export class TypeOrmAcademicScoringPersistence
  implements IAcademicScoringPersistence
{
  constructor(private readonly dataSource: DataSource) {}

  async persistScore(
    input: PersistAcademicScoringInput,
  ): Promise<PersistAcademicScoringResult> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const internship = await manager.findOne(InternshipEntity, {
          where: { id: input.internshipId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!internship) {
          throw new DomainException('NOT_FOUND', 'Internship not found');
        }
        if (internship.status !== InternshipStatus.EVALUATION) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            'Only EVALUATION internships can be graded',
          );
        }

        const evaluation = await manager.findOne(EmployerEvaluationEntity, {
          where: { internshipId: internship.id, supersededAt: IsNull() },
        });
        if (!evaluation) {
          throw new DomainException(
            'EMPLOYER_EVALUATION_MISSING',
            'Employer evaluation is required before academic scoring',
          );
        }

        const existingGrade = await manager.findOne(FinalGradeEntity, {
          where: { internshipId: internship.id },
        });
        if (existingGrade) {
          throw new DomainException(
            'CONFLICT',
            'Final grade already exists for this internship',
          );
        }

        const gradeEntity = manager.create(FinalGradeEntity, {
          id: input.finalGradeId,
          internshipId: internship.id,
          employerScore: input.employerScore,
          academicScore: input.academicScore,
          finalScore: input.finalScore,
          letterGrade: input.letterGrade,
          calculatedAt: input.now,
          updatedAt: input.now,
        });
        const saved = await manager.save(FinalGradeEntity, gradeEntity);

        await manager.update(
          InternshipEntity,
          { id: internship.id },
          {
            status: InternshipStatus.GRADED,
            locked: true,
            updatedAt: input.now,
          },
        );

        const history = manager.create(InternshipStatusHistoryEntity, {
          id: randomUUID(),
          internshipId: internship.id,
          fromStatus: InternshipStatus.EVALUATION,
          toStatus: InternshipStatus.GRADED,
          reason: null,
          changedBy: input.academicId,
          changedAt: input.now,
        });
        await manager.save(InternshipStatusHistoryEntity, history);

        return {
          id: saved.id,
          internshipId: saved.internshipId,
          employerScore: Number(saved.employerScore),
          academicScore: Number(saved.academicScore),
          finalScore: Number(saved.finalScore),
          letterGrade: saved.letterGrade,
        };
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainException(
          'CONFLICT',
          'Final grade already exists for this internship',
        );
      }
      throw error;
    }
  }
}
