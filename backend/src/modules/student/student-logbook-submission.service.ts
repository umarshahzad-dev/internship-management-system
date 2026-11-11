import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DomainException } from '../../common/exceptions/domain.exception';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { getHolidayWhere } from './student-holiday-scope';

@Injectable()
export class StudentLogbookSubmissionService {
  private readonly logger = new Logger('StudentService');

  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidayRepo: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepo: Repository<DailyLogEntity>,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly completeInternshipUseCase: CompleteInternshipUseCase,
    private readonly generateStajDefteriUseCase: GenerateStajDefteriUseCase,
  ) {}

  async submitLogbook(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.ONGOING &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca devam eden veya defter revizyonundaki staj teslim edilebilir',
        409,
      );
    }

    const holidays = await this.holidayRepo.find({
      where: getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((holiday) => holiday.holidayDate);
    const daysResult = this.workingDaysCalc.calculate(
      new Date(internship.startDate),
      new Date(internship.endDate),
      holidayDates,
    );

    const filledLogs = await this.dailyLogRepo.find({
      where: { internshipId },
    });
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
        400,
      );
    }

    await this.completeInternshipUseCase.execute(internshipId, studentId);

    let stajDefteriBuffer: Buffer | null = null;
    try {
      stajDefteriBuffer = await this.generateStajDefteriUseCase.execute(
        internshipId,
        studentId,
        'STUDENT',
      );
    } catch (error) {
      this.logger.warn(`Staj defteri compilation warning: ${error}`);
    }

    return {
      success: true,
      status: InternshipStatus.PENDING_EVALUATION,
      stajDefteriGenerated: Boolean(stajDefteriBuffer),
    };
  }
}
