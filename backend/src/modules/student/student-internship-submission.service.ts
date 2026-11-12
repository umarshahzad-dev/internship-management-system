import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';

import { IStudentInternshipSubmissionQueryRepository } from '../../application/ports/student-internship-submission-query-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';

@Injectable()
export class StudentInternshipSubmissionService {
  private readonly logger = new Logger('StudentService');

  constructor(
    private readonly submissionQueryRepository: IStudentInternshipSubmissionQueryRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly dataSource: DataSource,
    private readonly dateProvider: IDateProvider,
  ) {}

  async submitInternship(internshipId: string, studentId: string): Promise<void> {
    const internship = await this.submissionQueryRepository.findInternship(internshipId);
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon aşamasındaki stajlar teslim edilebilir',
        409,
      );
    }

    const requiredTypes = await this.submissionQueryRepository.findRequiredDocumentTypes(internship.departmentId);

    if (requiredTypes.length > 0) {
      const uploadedDocs = await this.submissionQueryRepository.findUploadedDocuments(internship.id);
      const uploadedTypeIds = new Set(uploadedDocs.map((document) => document.documentTypeId));
      for (const requiredType of requiredTypes) {
        const isIssizlik =
          requiredType.name.toLowerCase().includes('işsizlik') ||
          requiredType.name.toLowerCase().includes('issizlik');
        if (isIssizlik && internship.isPaidInternship === false) {
          continue;
        }
        if (!uploadedTypeIds.has(requiredType.id)) {
          throw new DomainException(
            'VALIDATION_ERROR',
            `Zorunlu belge eksik: ${requiredType.name}`,
            400,
          );
        }
      }
    }

    const holidays = await this.submissionQueryRepository.findHolidays(internship.departmentId);
    const holidayDates = holidays.map((holiday) => holiday.holidayDate);
    const daysResult = this.workingDaysCalc.calculate(
      new Date(internship.startDate),
      new Date(internship.endDate),
      holidayDates,
    );
    const department = await this.submissionQueryRepository.findDepartmentRules(internship.departmentId);
    const minDays = department?.minInternshipDays ?? 20;
    const maxDays = department?.maxInternshipDays ?? 60;
    this.workingDaysCalc.validateWorkingDays(daysResult.workingDaysCount, minDays, maxDays);

    const oldStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.PENDING_COMMISSION;
      await manager.save(InternshipEntity, internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: oldStatus,
        toStatus: InternshipStatus.PENDING_COMMISSION,
        reason: 'Öğrenci başvuruyu komisyon incelemesine sundu.',
        changedBy: studentId,
        changedAt: now,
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
