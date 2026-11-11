import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class AcademicEvaluationReviewService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
    private readonly dateProvider: IDateProvider,
  ) {}

  async finalizeEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    body: { result: 'PASS' | 'FAIL'; note?: string },
  ): Promise<void> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const evaluation = await this.evaluationRepository.findOne({
      where: { internshipId: id },
    });

    if (internship.status !== InternshipStatus.PENDING_EVALUATION || !evaluation) {
      throw new DomainException(
        'CONFLICT',
        'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.',
        409,
      );
    }

    const previousStatus = internship.status;
    const nextStatus =
      body.result === 'PASS' ? InternshipStatus.COMPLETED : InternshipStatus.REJECTED;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = nextStatus;
      internship.academicFinalizedAt = now;
      internship.academicFinalizedBy = academicId;
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: nextStatus,
        reason: body.note ? `Sonuç: ${body.result} - Not: ${body.note}` : `Sonuç: ${body.result}`,
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Değerlendirme Sonucunuz Açıklandı',
        body: `Stajınız komisyon tarafından değerlendirildi ve sonuç: ${body.result === 'PASS' ? 'BAŞARILI (GEÇTİ)' : 'BAŞARISIZ (KALDI)'} olarak belirlendi.`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  async requestRevisionEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Düzeltme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REVISION_REQUESTED;
      await manager.save(internship);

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
        reason: reason.trim(),
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Günlükleri İçin Düzeltme Talebi',
        body: `Staj defteri günlük kayıtlarınız için komisyon tarafından düzeltme talep edilmiştir. Gerekçe: ${reason.trim()}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }
}
