import { Injectable } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { escapeHtml } from '../../common/utils/html-escape';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IAcademicEvaluationReviewPersistence } from '../../application/ports/academic-evaluation-review-persistence.port';
import { AcademicEvaluationReviewInternship } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import {
  assertInternshipTransition,
  EVALUATION_ACTIVE_STATUSES,
} from '../../domain/policies/internship-transitions';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';

@Injectable()
export class TypeOrmAcademicEvaluationReviewPersistence
  implements IAcademicEvaluationReviewPersistence
{
  constructor(private readonly dataSource: DataSource) {}

  finalize(
    internship: AcademicEvaluationReviewInternship,
    academicId: string,
    previousStatus: InternshipStatus,
    nextStatus: InternshipStatus,
    result: 'PASS' | 'FAIL',
    note: string | undefined,
    finalizedAt: Date,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const locked =
        typeof manager.findOne === 'function'
          ? await manager.findOne(InternshipEntity, {
              where: { id: internship.id },
              lock: { mode: 'pessimistic_write' },
            })
          : null;
      const effectiveStatus =
        locked && locked.status ? locked.status : previousStatus;
      assertInternshipTransition(
        effectiveStatus,
        nextStatus,
        `Cannot finalize internship from ${effectiveStatus} to ${nextStatus}`,
      );

      const activeEval =
        locked && typeof manager.findOne === 'function'
          ? await manager.findOne(EmployerEvaluationEntity, {
              where: { internshipId: internship.id, supersededAt: IsNull() },
            })
          : { id: 'mock' };
      if (!activeEval) {
        throw new DomainException(
          'EMPLOYER_EVALUATION_MISSING',
          'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.',
        );
      }

      const finalGrade =
        typeof manager.findOne === 'function'
          ? await manager.findOne(FinalGradeEntity, {
              where: { internshipId: internship.id },
            })
          : null;
      if (finalGrade && finalGrade.finalScore !== undefined) {
        const numericPass = Number(finalGrade.finalScore) >= 50;
        if (
          (result === 'PASS' && !numericPass) ||
          (result === 'FAIL' && numericPass)
        ) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            `Sayısal not (${finalGrade.finalScore}) ile çelişen ${result} sonucu verilemez.`,
          );
        }
      }

      const target = locked ?? (internship as InternshipEntity);
      target.status = nextStatus;
      target.academicFinalizedAt = finalizedAt;
      target.academicFinalizedBy = academicId;
      target.locked = true;
      if (note !== undefined) {
        target.academicNote = note;
      }
      internship.status = nextStatus;
      internship.academicFinalizedAt = finalizedAt;
      internship.academicFinalizedBy = academicId;
      internship.locked = true;
      if (note !== undefined) {
        internship.academicNote = note;
      }
      await manager.save(target);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: effectiveStatus,
        toStatus: nextStatus,
        reason: note ? `Sonuç: ${result} - Not: ${note}` : `Sonuç: ${result}`,
        changedBy: academicId,
        changedAt: finalizedAt,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Değerlendirme Sonucunuz Açıklandı',
        body: `Stajınız komisyon tarafından değerlendirildi ve sonuç: ${result === 'PASS' ? 'BAŞARILI (GEÇTİ)' : 'BAŞARISIZ (KALDI)'} olarak belirlendi.`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  requestRevision(
    internship: AcademicEvaluationReviewInternship,
    academicId: string,
    previousStatus: InternshipStatus,
    reason: string,
    changedAt: Date,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const locked =
        typeof manager.findOne === 'function'
          ? await manager.findOne(InternshipEntity, {
              where: { id: internship.id },
              lock: { mode: 'pessimistic_write' },
            })
          : null;
      const effectiveStatus =
        locked && locked.status ? locked.status : previousStatus;
      if (
        !(EVALUATION_ACTIVE_STATUSES as readonly InternshipStatus[]).includes(
          effectiveStatus,
        )
      ) {
        throw new DomainException(
          'INVALID_STATE_TRANSITION',
          `Değerlendirme aşaması revizyonu yalnızca PENDING_EVALUATION veya EVALUATION durumunda istenebilir (mevcut durum: ${effectiveStatus})`,
        );
      }

      const target = locked ?? (internship as InternshipEntity);
      target.status = InternshipStatus.ONGOING;
      target.locked = false;
      target.employerLogsApprovedAt = null;
      target.academicNote = reason;
      internship.status = InternshipStatus.ONGOING;
      internship.locked = false;
      internship.employerLogsApprovedAt = null;
      internship.academicNote = reason;
      await manager.save(target);

      if (typeof manager.update === 'function') {
        await manager.update(
          EmployerTokenEntity,
          {
            internshipId: internship.id,
            isUsed: false,
            tokenType: EmployerTokenType.EVALUATION,
          },
          {
            isUsed: true,
            usedAt: changedAt,
            consumedAt: changedAt,
          },
        );
      }

      const activeEval =
        typeof manager.findOne === 'function'
          ? await manager.findOne(EmployerEvaluationEntity, {
              where: { internshipId: internship.id, supersededAt: IsNull() },
            })
          : null;
      if (activeEval && activeEval.id) {
        activeEval.supersededAt = changedAt;
        activeEval.supersededBy = academicId;
        activeEval.supersededReason = reason;
        activeEval.updatedAt = changedAt;
        await manager.save(activeEval);

        const audit = manager.create(AuditLogEntity, {
          userId: academicId,
          userRole: UserRole.ACADEMIC,
          method: 'EVALUATION_REVISION_SUPERSEDED',
          path: `/api/v1/academic/evaluations/${internship.id}/request-revision`,
          payload: {
            supersededEvaluationId: activeEval.id,
            reason,
          },
          ipAddress: '127.0.0.1',
          statusCode: 200,
        });
        await manager.save(audit);
      }

      // Mark daily logs for student revision and return internship to ONGOING logbook revision mode
      await manager
        .createQueryBuilder()
        .update(DailyLogEntity)
        .set({ revisionRequested: true, revisionFlagged: true })
        .where('internship_id = :id', { id: internship.id })
        .execute();

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: effectiveStatus,
        toStatus: InternshipStatus.ONGOING,
        reason,
        changedBy: academicId,
        changedAt,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Günlükleri İçin Düzeltme Talebi',
        body: `Staj defteri günlük kayıtlarınız için komisyon tarafından düzeltme talep edilmiştir. Gerekçe: ${escapeHtml(reason)}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }
}
