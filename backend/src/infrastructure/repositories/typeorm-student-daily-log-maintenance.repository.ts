import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  IStudentDailyLogMaintenanceRepository,
  NewStudentDailyLog,
  StudentDailyLogInternshipRecord,
  StudentDailyLogRecord,
  StudentDailyLogWithInternship,
} from '../../application/ports/student-daily-log-maintenance-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

@Injectable()
export class TypeOrmStudentDailyLogMaintenanceRepository implements IStudentDailyLogMaintenanceRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
    @Optional()
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly history?: Repository<InternshipStatusHistoryEntity>,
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

  async isInLogbookRevision(internshipId: string): Promise<boolean> {
    if (this.history) {
      const latest = await this.history.findOne({
        where: { internshipId },
        order: { changedAt: 'DESC' },
      });
      if (
        latest &&
        latest.toStatus === InternshipStatus.ONGOING &&
        (latest.fromStatus === InternshipStatus.PENDING_EVALUATION ||
          latest.fromStatus === InternshipStatus.EVALUATION)
      ) {
        return true;
      }
    }

    const flagged = await this.dailyLogs.findOne({
      where: [
        { internshipId, revisionFlagged: true },
        { internshipId, revisionRequested: true },
      ],
    });
    return Boolean(flagged);
  }
}
