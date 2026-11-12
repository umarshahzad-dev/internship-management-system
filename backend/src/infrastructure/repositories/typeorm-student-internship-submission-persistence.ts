import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { IStudentInternshipSubmissionPersistence } from '../../application/ports/student-internship-submission-persistence.port';
import { StudentInternshipSubmissionRecord } from '../../application/ports/student-internship-submission-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmStudentInternshipSubmissionPersistence implements IStudentInternshipSubmissionPersistence {
  private readonly logger = new Logger('StudentService');

  constructor(private readonly dataSource: DataSource) {}

  submit(
    internship: StudentInternshipSubmissionRecord,
    studentId: string,
    previousStatus: InternshipStatus,
    submittedAt: Date,
  ) {
    return this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.PENDING_COMMISSION;
      await manager.save(InternshipEntity, internship as InternshipEntity);

      const history = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.PENDING_COMMISSION,
        reason: 'Öğrenci başvuruyu komisyon incelemesine sundu.',
        changedBy: studentId,
        changedAt: submittedAt,
      });
      await manager.save(InternshipStatusHistoryEntity, history);

      const academics = await manager.find(UserEntity, {
        where: {
          role: UserRole.ACADEMIC,
          departmentId: internship.departmentId,
          isActive: true,
        },
      });

      if (academics.length === 0) {
        this.logger.warn(
          `No academic found for department ${internship.departmentId}. Skipping notification.`,
        );
      } else {
        for (const academic of academics) {
          const outbox = manager.create(NotificationOutboxEntity, {
            recipientEmail: academic.email,
            subject: 'Yeni Staj Başvurusu İnceleme Bekliyor',
            body: `Öğrencinin staj başvurusu (${internship.id}) komisyon onayına sunuldu.`,
            status: OutboxStatus.PENDING,
            retryCount: 0,
            lastError: null,
          });
          await manager.save(NotificationOutboxEntity, outbox);
        }
      }
    });
  }
}
