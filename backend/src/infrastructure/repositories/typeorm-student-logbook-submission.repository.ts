import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IStudentLogbookSubmissionRepository } from '../../application/ports/student-logbook-submission-repository.port';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentLogbookSubmissionRepository implements IStudentLogbookSubmissionRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
  ) {}

  findInternship(id: string) {
    return this.internships.findOne({ where: { id } });
  }

  findHolidays(departmentId: string | null) {
    return this.holidays.find({
      where: departmentId
        ? [{ departmentId }, { departmentId: IsNull() }]
        : [{ departmentId: IsNull() }],
    });
  }

  findDailyLogs(internshipId: string) {
    return this.dailyLogs.find({ where: { internshipId } });
  }
}
