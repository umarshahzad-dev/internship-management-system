import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IAcademicEvaluationReviewPersistence } from '../../application/ports/academic-evaluation-review-persistence.port';
import { AcademicEvaluationReviewInternship } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';

@Injectable()
export class TypeOrmAcademicEvaluationReviewPersistence implements IAcademicEvaluationReviewPersistence {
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
      internship.status = nextStatus;
      internship.academicFinalizedAt = finalizedAt;
      internship.academicFinalizedBy = academicId;
      await manager.save(internship as InternshipEntity);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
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
      internship.status = InternshipStatus.REVISION_REQUESTED;
      await manager.save(internship as InternshipEntity);

      // Unlock daily logs for student edit
      await manager
        .createQueryBuilder()
        .update(DailyLogEntity)
        .set({ revisionRequested: true })
        .where('internship_id = :id', { id: internship.id })
        .execute();

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.REVISION_REQUESTED,
        reason,
        changedBy: academicId,
        changedAt,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Günlükleri İçin Düzeltme Talebi',
        body: `Staj defteri günlük kayıtlarınız için komisyon tarafından düzeltme talep edilmiştir. Gerekçe: ${reason}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }
}
