import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  IStudentLogbookQueryRepository,
  StudentDailyLogRecord,
  StudentLogbookInternshipRecord,
} from '../../application/ports/student-logbook-query-repository.port';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentLogbookQueryRepository implements IStudentLogbookQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
  ) {}

  findInternship(internshipId: string): Promise<StudentLogbookInternshipRecord | null> {
    return this.internships.findOne({ where: { id: internshipId } });
  }

  findHolidays(departmentId: string | null): Promise<Array<{ holidayDate: Date }>> {
    return this.holidays.find({
      where: departmentId
        ? [{ departmentId }, { departmentId: IsNull() }]
        : [{ departmentId: IsNull() }],
    });
  }

  findDailyLogs(internshipId: string): Promise<StudentDailyLogRecord[]> {
    return this.dailyLogs.find({ where: { internshipId }, order: { logDate: 'ASC' } });
  }
}
