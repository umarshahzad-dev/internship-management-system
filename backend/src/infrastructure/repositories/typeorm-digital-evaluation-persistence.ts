import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, IsNull } from 'typeorm';
import {
  IDigitalEvaluationPersistence,
  PersistDigitalEvaluationInput,
  PersistDigitalEvaluationResult,
} from '../../application/ports/digital-evaluation-persistence.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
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
export class TypeOrmDigitalEvaluationPersistence
  implements IDigitalEvaluationPersistence
{
  constructor(private readonly dataSource: DataSource) {}

  async submitDigitalEvaluation(
    input: PersistDigitalEvaluationInput,
  ): Promise<PersistDigitalEvaluationResult> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const token = await manager.findOne(EmployerTokenEntity, {
          where: { tokenHash: input.tokenHash },
          lock: { mode: 'pessimistic_write' },
        });
        if (!token) {
          throw new DomainException('NOT_FOUND', 'Invalid token');
        }
        if (token.tokenType !== EmployerTokenType.EVALUATION) {
          throw new DomainException(
            'FORBIDDEN',
            'Token cannot be used for employer evaluation',
          );
        }
        if (token.isUsed) {
          throw new DomainException('TOKEN_USED', 'Token already used');
        }
        if (input.now > token.expiresAt) {
          throw new DomainException('TOKEN_EXPIRED', 'Token expired');
        }

        const internship = await manager.findOne(InternshipEntity, {
          where: { id: input.internshipId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!internship) {
          throw new DomainException('NOT_FOUND', 'Internship not found');
        }
        if (internship.status !== InternshipStatus.PENDING_EVALUATION) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            'Employer evaluation can only be submitted while awaiting evaluation',
          );
        }

        const existingEval = await manager.findOne(EmployerEvaluationEntity, {
          where: { internshipId: internship.id, supersededAt: IsNull() },
        });
        if (existingEval) {
          throw new DomainException(
            'CONFLICT',
            'Evaluation already exists for this internship',
          );
        }

        const evaluation = manager.create(EmployerEvaluationEntity, {
          id: input.evaluationId,
          internshipId: internship.id,
          method: EvaluationMethod.DIGITAL,
          employerName: input.employerName.trim(),
          enteredBy: null,
          grades: JSON.parse(JSON.stringify(input.grades)),
          comments: input.comments?.trim() || null,
          scannedSicilFisiPath: null,
          submittedAt: input.now,
          updatedAt: input.now,
          supersededAt: null,
          supersededBy: null,
          supersededReason: null,
        });
        const saved = await manager.save(EmployerEvaluationEntity, evaluation);

        await manager.update(
          InternshipEntity,
          { id: internship.id },
          {
            status: InternshipStatus.EVALUATION,
            employerLogsApprovedAt: input.now,
            updatedAt: input.now,
          },
        );

        const history = manager.create(InternshipStatusHistoryEntity, {
          id: randomUUID(),
          internshipId: internship.id,
          fromStatus: InternshipStatus.PENDING_EVALUATION,
          toStatus: InternshipStatus.EVALUATION,
          reason: 'İşveren dijital değerlendirmesi tamamlandı.',
          changedBy: null,
          changedAt: input.now,
        });
        await manager.save(InternshipStatusHistoryEntity, history);

        await manager.update(
          EmployerTokenEntity,
          { tokenHash: token.tokenHash },
          { isUsed: true, usedAt: input.now, consumedAt: input.now },
        );

        return {
          id: saved.id,
          internshipId: internship.id,
          method: EvaluationMethod.DIGITAL,
          submittedAt: saved.submittedAt,
        };
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainException(
          'CONFLICT',
          'Evaluation already exists for this internship',
        );
      }
      throw error;
    }
  }
}
