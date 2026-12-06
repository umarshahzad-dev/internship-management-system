import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { EmployerEvaluation } from '../../domain/entities/employer-evaluation.entity';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerEvaluationMapper } from '../mappers/employer-evaluation.mapper';

@Injectable()
export class EmployerEvaluationRepository extends IEmployerEvaluationRepository {
  constructor(
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
  ) {
    super();
  }

  async findByInternship(
    internshipId: string,
  ): Promise<EmployerEvaluation | null> {
    const entity = await this.evaluationRepository.findOne({
      where: { internshipId, supersededAt: IsNull() },
    });
    return entity ? EmployerEvaluationMapper.toDomain(entity) : null;
  }

  async create(evaluation: EmployerEvaluation): Promise<EmployerEvaluation> {
    const entity = EmployerEvaluationMapper.toPersistence(evaluation);
    const saved = await this.evaluationRepository.save(entity);
    return EmployerEvaluationMapper.toDomain(saved);
  }

  async supersede(
    evaluationId: string,
    academicId: string,
    reason: string,
    supersededAt: Date,
  ): Promise<void> {
    await this.evaluationRepository.update(
      { id: evaluationId, supersededAt: IsNull() },
      {
        supersededAt,
        supersededBy: academicId,
        supersededReason: reason.trim(),
        updatedAt: supersededAt,
      },
    );
  }
}
