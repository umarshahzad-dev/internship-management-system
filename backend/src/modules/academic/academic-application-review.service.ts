import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';

@Injectable()
export class AcademicApplicationReviewService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    private readonly dateProvider: IDateProvider,
  ) {}

  async approveApplication(id: string, departmentId: string, academicId: string): Promise<void> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot approve internship with status ${internship.status}. Expected PENDING_COMMISSION.`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.APPROVED_PENDING_SGK;
      internship.commissionApprovalTimestamp = now;
      internship.commissionApprovalUserId = academicId;
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.APPROVED_PENDING_SGK,
        reason: 'Staj Komisyonu tarafından onaylandı',
        changedBy: academicId,
        changedAt: now,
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

  async rejectApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Reddetme gerekçesi en az 10 karakter olmalıdır', 400);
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
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot reject internship with status ${internship.status}`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REJECTED;
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.REJECTED,
        reason: reason.trim(),
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Başvurunuz Reddedildi',
        body: `Staj başvurunuz Staj Komisyonu tarafından reddedilmiştir. Gerekçe: ${reason.trim()}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  async requestRevisionApplication(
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
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot request revision for internship with status ${internship.status}`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REVISION_REQUESTED;
      internship.locked = false; // Unlocks student draft for editing
      await manager.save(internship);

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
        subject: 'Staj Başvurunuz İçin Düzeltme İstendi',
        body: `Staj başvurunuz için düzeltme talep edilmiştir. Başvurunuz düzenlemeye açılmıştır. Gerekçe: ${reason.trim()}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }
}
