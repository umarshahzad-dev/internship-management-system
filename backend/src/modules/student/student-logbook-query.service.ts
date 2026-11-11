import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { getHolidayWhere } from './student-holiday-scope';

@Injectable()
export class StudentLogbookQueryService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidayRepo: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepo: Repository<DailyLogEntity>,
    private readonly workingDaysCalc: WorkingDaysCalculator,
  ) {}

  async getDailyLogs(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    const holidays = await this.holidayRepo.find({
      where: getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((h) => h.holidayDate);

    let daysResult = { workingDays: [] as Date[], workingDaysCount: 0 };
    const start = new Date(internship.startDate);
    const end = new Date(internship.endDate);
    if (start <= end) {
      try {
        daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
      } catch {
        daysResult = { workingDays: [], workingDaysCount: 0 };
      }
    }

    const filledLogs = await this.dailyLogRepo.find({
      where: { internshipId },
      order: { logDate: 'ASC' },
    });

    const logsByDate = new Map<string, DailyLogEntity>();
    for (const log of filledLogs) {
      const date = new Date(log.logDate).toISOString().slice(0, 10);
      logsByDate.set(date, log);
    }

    return daysResult.workingDays.map((dayDate, index) => {
      const date = dayDate.toISOString().slice(0, 10);
      const existing = logsByDate.get(date);

      return {
        dayNumber: index + 1,
        date,
        id: existing ? existing.id : null,
        isFilled: Boolean(existing),
        isRevisionFlagged: Boolean(existing?.revisionFlagged || existing?.revisionRequested),
        revisionNote: existing?.revisionNote ?? null,
        department: existing?.department ?? null,
        content: existing?.content ?? '',
        attachmentStorageKey: existing?.attachmentStorageKey ?? null,
        attachmentUrl: existing?.attachmentStorageKey
          ? `/api/v1/daily-logs/${existing.id}/attachment`
          : null,
      };
    });
  }
}
