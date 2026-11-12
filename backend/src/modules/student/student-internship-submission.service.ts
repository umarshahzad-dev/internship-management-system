import { Injectable } from '@nestjs/common';

import { IStudentInternshipSubmissionPersistence } from '../../application/ports/student-internship-submission-persistence.port';
import { IStudentInternshipSubmissionQueryRepository } from '../../application/ports/student-internship-submission-query-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class StudentInternshipSubmissionService {
  constructor(
    private readonly submissionQueryRepository: IStudentInternshipSubmissionQueryRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly submissionPersistence: IStudentInternshipSubmissionPersistence,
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

    await this.submissionPersistence.submit(internship, studentId, oldStatus, now);
  }
}
