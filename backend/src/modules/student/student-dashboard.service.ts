import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import {
  getStudentDashboardNextAction,
  mapStudentDashboardActiveInternship,
  mapStudentDashboardCalendar,
  mapStudentDashboardHistory,
} from './student-dashboard.mapper';
import { AcademicCalendarEntity } from '../../infrastructure/database/entities/academic-calendar.entity';
import { AnnouncementEntity } from '../../infrastructure/database/entities/announcement.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { ACTIVE_STATUSES } from './student-active-statuses';
import { getHolidayWhere } from './student-holiday-scope';

@Injectable()
export class StudentDashboardService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidayRepo: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepo: Repository<DailyLogEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepo: Repository<EmployerEvaluationEntity>,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepo: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(EmployerTokenEntity)
    private readonly tokenRepo: Repository<EmployerTokenEntity>,
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepo: Repository<AnnouncementEntity>,
    @InjectRepository(AcademicCalendarEntity)
    private readonly calendarRepo: Repository<AcademicCalendarEntity>,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getDashboard(studentId: string) {
    const student = await this.userRepo.findOne({
      where: { id: studentId },
      relations: { department: true },
    });
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı', 404);
    }

    // 1. Active Internship
    const activeEntity = await this.internshipRepo.findOne({
      where: {
        studentId,
        status: In(ACTIVE_STATUSES),
      },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });

    let activeInternship: Record<string, unknown> | null = null;
    const now = this.dateProvider.now();

    if (activeEntity) {
      // Holidays
      const holidays = await this.holidayRepo.find({
        where: getHolidayWhere(student.departmentId),
      });
      const holidayDates = holidays.map((h) => h.holidayDate);

      let daysResult = { workingDays: [] as Date[], workingDaysCount: 0 };
      const start = new Date(activeEntity.startDate);
      const end = new Date(activeEntity.endDate);
      if (start <= end) {
        try {
          daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
        } catch {
          daysResult = { workingDays: [], workingDaysCount: 0 };
        }
      }

      let filledLogsCount = 0;
      let hasEvaluation = false;
      if (activeEntity.status === InternshipStatus.ONGOING) {
        filledLogsCount = await this.dailyLogRepo.count({
          where: { internshipId: activeEntity.id },
        });
      } else if (
        activeEntity.status === InternshipStatus.PENDING_EVALUATION ||
        activeEntity.status === InternshipStatus.EVALUATION
      ) {
        const evaluation = await this.evaluationRepo.findOne({
          where: { internshipId: activeEntity.id },
        });
        hasEvaluation = Boolean(evaluation);
      }
      const nextAction = getStudentDashboardNextAction(
        activeEntity.status,
        filledLogsCount,
        daysResult.workingDaysCount,
        hasEvaluation,
      );

      // Revision note if REVISION_REQUESTED
      let revisionNote: string | null = activeEntity.academicNote ?? null;
      if (!revisionNote && activeEntity.status === InternshipStatus.REVISION_REQUESTED) {
        const lastRevHistory = await this.historyRepo.findOne({
          where: {
            internshipId: activeEntity.id,
            toStatus: InternshipStatus.REVISION_REQUESTED,
          },
          order: { changedAt: 'DESC' },
        });
        revisionNote = lastRevHistory?.reason ?? null;
      }

      // Employer evaluation token status
      const latestToken = await this.tokenRepo.findOne({
        where: { internshipId: activeEntity.id, tokenType: EmployerTokenType.EVALUATION },
        order: { createdAt: 'DESC' },
      });

      let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
      let employerTokenExpiresAt: string | null = null;

      if (latestToken) {
        employerTokenExpiresAt = latestToken.expiresAt.toISOString();
        if (latestToken.isUsed) {
          employerEvaluationStatus = 'SUBMITTED';
        } else if (new Date(latestToken.expiresAt) < now) {
          employerEvaluationStatus = 'EXPIRED';
        } else {
          employerEvaluationStatus = 'PENDING';
        }
      }

      activeInternship = mapStudentDashboardActiveInternship(
        activeEntity,
        daysResult.workingDaysCount,
        nextAction,
        revisionNote,
        employerEvaluationStatus,
        employerTokenExpiresAt,
      );
    }

    // 2. History
    const historyEntities = await this.internshipRepo.find({
      where: {
        studentId,
        status: In([
          InternshipStatus.COMPLETED,
          InternshipStatus.REJECTED,
          InternshipStatus.CANCELLED,
          InternshipStatus.WITHDRAWN,
        ]),
      },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });

    const history = mapStudentDashboardHistory(historyEntities);

    // 3. Announcements (Global + Student Department)
    const announcements = await this.announcementRepo.find({
      where: student.departmentId
        ? [
            { isActive: true, departmentId: student.departmentId },
            { isActive: true, departmentId: IsNull() },
          ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
      take: 5,
    });

    // 4. Upcoming Calendar
    const terms = await this.calendarRepo.find({
      order: { applicationStart: 'ASC' },
    });

    const holidays = await this.holidayRepo.find({
      where: getHolidayWhere(student.departmentId),
      order: { holidayDate: 'ASC' },
    });

    const upcomingCalendar = mapStudentDashboardCalendar(terms, holidays, now);

    return {
      activeInternship,
      history,
      announcements: announcements.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        createdAt: a.createdAt,
      })),
      upcomingCalendar,
    };
  }
}
