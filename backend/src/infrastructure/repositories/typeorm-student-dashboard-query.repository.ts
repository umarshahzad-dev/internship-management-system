import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { IStudentDashboardQueryRepository } from '../../application/ports/student-dashboard-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { AcademicCalendarEntity } from '../database/entities/academic-calendar.entity';
import { AnnouncementEntity } from '../database/entities/announcement.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { UserEntity } from '../database/entities/user.entity';
import { getHolidayWhere } from './student-holiday-scope';

@Injectable()
export class TypeOrmStudentDashboardQueryRepository implements IStudentDashboardQueryRepository {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluations: Repository<EmployerEvaluationEntity>,
    @InjectRepository(InternshipStatusHistoryEntity) private readonly history: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly tokens: Repository<EmployerTokenEntity>,
    @InjectRepository(AnnouncementEntity) private readonly announcements: Repository<AnnouncementEntity>,
    @InjectRepository(AcademicCalendarEntity) private readonly calendar: Repository<AcademicCalendarEntity>,
  ) { }

  findStudent(id: string) {
    return this.users.findOne({ where: { id }, relations: { department: true } });
  }

  findActiveInternship(studentId: string, statuses: readonly InternshipStatus[]) {
    return this.internships.findOne({
      where: { studentId, status: In([...statuses]) },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  }

  findWorkingHolidays(departmentId: string | null) {
    return this.holidays.find({ where: getHolidayWhere(departmentId) });
  }

  countDailyLogs(internshipId: string) {
    return this.dailyLogs.count({ where: { internshipId } });
  }

  findEvaluation(internshipId: string) {
    return this.evaluations.findOne({ where: { internshipId, supersededAt: IsNull() } });
  }

  findLatestRevision(internshipId: string) {
    return this.history.findOne({
      where: { internshipId, toStatus: InternshipStatus.REVISION_REQUESTED },
      order: { changedAt: 'DESC' },
    });
  }

  findLatestStatusTransition(internshipId: string) {
    return this.history.findOne({
      where: { internshipId },
      order: { changedAt: 'DESC' },
    });
  }

  findLatestEvaluationToken(internshipId: string) {
    return this.tokens.findOne({
      where: { internshipId, tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    });
  }

  findHistory(studentId: string, statuses: readonly InternshipStatus[]) {
    return this.internships.find({
      where: { studentId, status: In([...statuses]) },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  }

  findActiveAnnouncements(departmentId: string | null) {
    return this.announcements.find({
      where: departmentId
        ? [
          { isActive: true, departmentId },
          { isActive: true, departmentId: IsNull() },
        ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
      take: 5,
    });
  }

  findCalendarTerms() {
    return this.calendar.find({ order: { applicationStart: 'ASC' } });
  }

  findCalendarHolidays(departmentId: string | null) {
    return this.holidays.find({
      where: getHolidayWhere(departmentId),
      order: { holidayDate: 'ASC' },
    });
  }
}
