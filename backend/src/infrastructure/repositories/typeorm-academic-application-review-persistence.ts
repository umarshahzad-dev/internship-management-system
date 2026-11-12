import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IAcademicApplicationReviewPersistence } from '../../application/ports/academic-application-review-persistence.port';
import { AcademicApplicationReviewInternshipRecord } from '../../application/ports/academic-application-review-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmAcademicApplicationReviewPersistence implements IAcademicApplicationReviewPersistence {
  constructor(private readonly dataSource: DataSource) {}

  approve(
    internship: AcademicApplicationReviewInternshipRecord,
    departmentId: string,
    academicId: string,
    previousStatus: InternshipStatus,
    changedAt: Date,
  ) {
    return this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.APPROVED_PENDING_SGK;
      internship.commissionApprovalTimestamp = changedAt;
      internship.commissionApprovalUserId = academicId;
      await manager.save(internship as InternshipEntity);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.APPROVED_PENDING_SGK,
        reason: 'Staj Komisyonu tarafından onaylandı',
        changedBy: academicId,
        changedAt,
      });
      await manager.save(history);

      // Ensure SgkTrackingEntity is created for SGK queue
      const existingSgk = await manager.findOne(SgkTrackingEntity, {
        where: { internshipId: internship.id },
      });
      if (!existingSgk) {
        const sgk = manager.create(SgkTrackingEntity, {
          internshipId: internship.id,
          status: SgkStatus.PENDING,
        });
        await manager.save(sgk);
      }

      // Enqueue notification to Administrative staff (Outbox pattern)
      const adminUsers = await manager.find(UserEntity, {
        where: { departmentId, role: UserRole.ADMINISTRATIVE, isActive: true },
      });
      for (const staff of adminUsers) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientUserId: staff.id,
          recipientEmail: staff.email,
          subject: 'Yeni SGK İşlemi Bekleyen Staj',
          body: `${internship.student.firstName} ${internship.student.lastName} isimli öğrencinin staj başvurusu onaylandı ve SGK işlem kuyruğuna aktarıldı.`,
          linkRoute: '/admin-dashboard',
          status: OutboxStatus.PENDING,
          retryCount: 0,
        });
        await manager.save(outbox);
      }
    });
  }

  reject(
    internship: AcademicApplicationReviewInternshipRecord,
    academicId: string,
    previousStatus: InternshipStatus,
    reason: string,
    changedAt: Date,
  ) {
    return this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REJECTED;
      await manager.save(internship as InternshipEntity);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.REJECTED,
        reason,
        changedBy: academicId,
        changedAt,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Başvurunuz Reddedildi',
        body: `Staj başvurunuz Staj Komisyonu tarafından reddedilmiştir. Gerekçe: ${reason}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  requestRevision(
    internship: AcademicApplicationReviewInternshipRecord,
    academicId: string,
    previousStatus: InternshipStatus,
    reason: string,
    changedAt: Date,
  ) {
    return this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REVISION_REQUESTED;
      internship.locked = false; // Unlocks student draft for editing
      await manager.save(internship as InternshipEntity);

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
        subject: 'Staj Başvurunuz İçin Düzeltme İstendi',
        body: `Staj başvurunuz için düzeltme talep edilmiştir. Başvurunuz düzenlemeye açılmıştır. Gerekçe: ${reason}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }
}
