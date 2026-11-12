import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  IStudentDailyLogMaintenanceRepository,
  NewStudentDailyLog,
  StudentDailyLogInternshipRecord,
  StudentDailyLogRecord,
  StudentDailyLogWithInternship,
} from '../../application/ports/student-daily-log-maintenance-repository.port';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

@Injectable()
export class TypeOrmStudentDailyLogMaintenanceRepository implements IStudentDailyLogMaintenanceRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
  ) {}

  findInternship(id: string): Promise<StudentDailyLogInternshipRecord | null> {
    return this.internships.findOne({ where: { id } });
  }

  findByInternshipAndDate(internshipId: string, logDate: Date): Promise<StudentDailyLogRecord | null> {
    return this.dailyLogs.findOne({ where: { internshipId, logDate } });
  }

  create(log: NewStudentDailyLog): StudentDailyLogRecord {
    return this.dailyLogs.create(log);
  }

  save(log: StudentDailyLogRecord): Promise<StudentDailyLogRecord> {
    return this.dailyLogs.save(log as DailyLogEntity);
  }

  findByIdWithInternship(id: string): Promise<StudentDailyLogWithInternship | null> {
    return this.dailyLogs.findOne({ where: { id }, relations: { internship: true } });
  }

  async deleteById(id: string): Promise<void> {
    await this.dailyLogs.delete({ id });
  }
}
