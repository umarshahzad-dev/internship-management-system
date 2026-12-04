import { Injectable, Optional } from '@nestjs/common';

import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IStudentLogbookSubmissionRepository } from '../../application/ports/student-logbook-submission-repository.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

@Injectable()
export class StudentLogbookSubmissionService {
  constructor(
    private readonly logbookSubmissionRepository: IStudentLogbookSubmissionRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly completeInternshipUseCase: CompleteInternshipUseCase,
    private readonly generateStajDefteriUseCase: GenerateStajDefteriUseCase,
    @Optional() private readonly logger?: IApplicationLogger,
  ) {}

  async submitLogbook(internshipId: string, studentId: string) {
    const internship = await this.logbookSubmissionRepository.findInternship(internshipId);
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı');
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi');
    }

    const isOngoing = internship.status === InternshipStatus.ONGOING;
    const isAlreadySubmitted =
      internship.status === InternshipStatus.PENDING_EVALUATION;

    if (!isOngoing && !isAlreadySubmitted) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca devam eden stajın defteri teslim edilebilir',
      );
    }

    if (isOngoing) {
      const holidays = await this.logbookSubmissionRepository.findHolidays(
        internship.departmentId,
      );
      const holidayDates = holidays.map((holiday) => holiday.holidayDate);
      const daysResult = this.workingDaysCalc.calculate(
        new Date(internship.startDate),
        new Date(internship.endDate),
        holidayDates,
      );

      const filledLogs = await this.logbookSubmissionRepository.findDailyLogs(
        internshipId,
      );
      const filledDates = new Set(
        filledLogs.map((log) => new Date(log.logDate).toISOString().slice(0, 10)),
      );

      const missingDays: string[] = [];
      for (const expectedDay of daysResult.workingDays) {
        const dateString = expectedDay.toISOString().slice(0, 10);
        if (!filledDates.has(dateString)) {
          missingDays.push(dateString);
        }
      }

      if (missingDays.length > 0) {
        throw new DomainException(
          'VALIDATION_ERROR',
          `Defter teslim edilemedi. Eksik günler var: ${missingDays.slice(0, 5).join(', ')}${missingDays.length > 5 ? '...' : ''}`,
        );
      }

      await this.completeInternshipUseCase.execute(internshipId, studentId);
    }

    try {
      await this.generateStajDefteriUseCase.execute(
        internshipId,
        studentId,
        'STUDENT',
      );
    } catch (error) {
      this.logger?.error(
        StudentLogbookSubmissionService.name,
        'Staj defteri PDF generation failed after logbook completion was committed',
        error,
        {
          internshipId,
          committedStatus: InternshipStatus.PENDING_EVALUATION,
          isRetry: isAlreadySubmitted,
        },
      );
      throw new DomainException(
        'LOGBOOK_SUBMITTED_PDF_GENERATION_FAILED',
        'Staj defteriniz teslim edildi ve işveren değerlendirme aşamasına (PENDING_EVALUATION) geçirildi; teslim işleminiz geri alınmamıştır ancak Staj Defteri PDF belgesi şu anda oluşturulamadı. PDF belgesini daha sonra tekrar indirebilirsiniz.',
      );
    }

    return {
      success: true,
      status: InternshipStatus.PENDING_EVALUATION,
      stajDefteriGenerated: true,
    };
  }
}
