import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, IsNull } from 'typeorm';
import {
  IInternshipFinalizationPersistence,
  PersistInternshipFinalizationInput,
} from '../../application/ports/internship-finalization-persistence.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';

@Injectable()
export class TypeOrmInternshipFinalizationPersistence
  implements IInternshipFinalizationPersistence
{
  constructor(private readonly dataSource: DataSource) {}

  async finalize(input: PersistInternshipFinalizationInput): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const internship = await manager.findOne(InternshipEntity, {
        where: { id: input.internshipId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }
      if (internship.status !== InternshipStatus.GRADED) {
        throw new DomainException(
          'INVALID_STATE_TRANSITION',
          'Only GRADED internships can be finalized',
        );
      }

      const activeEval = await manager.findOne(EmployerEvaluationEntity, {
        where: { internshipId: internship.id, supersededAt: IsNull() },
      });
      if (!activeEval) {
        throw new DomainException(
          'EMPLOYER_EVALUATION_MISSING',
          'Employer evaluation is required before finalization',
        );
      }

      const finalGrade = await manager.findOne(FinalGradeEntity, {
        where: { internshipId: internship.id },
      });
      const nextStatus =
        finalGrade && Number(finalGrade.finalScore) < 50
          ? InternshipStatus.REJECTED
          : InternshipStatus.COMPLETED;

      await manager.update(
        InternshipEntity,
        { id: internship.id },
        {
          status: nextStatus,
          locked: true,
          academicFinalizedAt: input.now,
          academicFinalizedBy: input.userId,
          updatedAt: input.now,
        },
      );

      const history = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: InternshipStatus.GRADED,
        toStatus: nextStatus,
        reason: null,
        changedBy: input.userId,
        changedAt: input.now,
      });
      await manager.save(InternshipStatusHistoryEntity, history);

      const loadedWithStudent = await manager.findOne(InternshipEntity, {
        where: { id: internship.id },
        relations: { student: true },
      });
      if (loadedWithStudent?.student?.email) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientEmail: loadedWithStudent.student.email,
          subject: 'Staj Değerlendirme Sonucunuz Açıklandı',
          body: `Stajınız komisyon tarafından değerlendirildi ve sonuç: ${nextStatus === InternshipStatus.COMPLETED ? 'BAŞARILI (GEÇTİ)' : 'BAŞARISIZ (KALDI)'} olarak belirlendi.`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
        });
        await manager.save(NotificationOutboxEntity, outbox);
      }
    });
  }
}
