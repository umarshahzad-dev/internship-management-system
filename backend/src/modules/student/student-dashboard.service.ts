import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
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

      // Next Action derivation
      let nextAction = 'UPLOAD_DOCUMENTS';
      if (activeEntity.status === InternshipStatus.REVISION_REQUESTED) {
        nextAction = 'REVISION_REQUIRED';
      } else if (activeEntity.status === InternshipStatus.DRAFT) {
        nextAction = 'UPLOAD_DOCUMENTS';
      } else if (activeEntity.status === InternshipStatus.PENDING_COMMISSION) {
        nextAction = 'WAIT_FOR_COMMISSION';
      } else if (activeEntity.status === InternshipStatus.APPROVED_PENDING_SGK) {
        nextAction = 'WAIT_FOR_SGK';
      } else if (activeEntity.status === InternshipStatus.ONGOING) {
        const filledLogsCount = await this.dailyLogRepo.count({
          where: { internshipId: activeEntity.id },
        });
        if (filledLogsCount >= daysResult.workingDaysCount && daysResult.workingDaysCount > 0) {
          nextAction = 'LOGBOOK_READY';
        } else {
          nextAction = 'START_LOGGING';
        }
      } else if (
        activeEntity.status === InternshipStatus.PENDING_EVALUATION ||
        activeEntity.status === InternshipStatus.EVALUATION
      ) {
        const evaluation = await this.evaluationRepo.findOne({
          where: { internshipId: activeEntity.id },
        });
        if (evaluation) {
          nextAction = 'WAIT_FOR_GRADING';
        } else {
          nextAction = 'WAIT_FOR_EMPLOYER';
        }
      } else if (activeEntity.status === InternshipStatus.GRADED) {
        nextAction = 'WAIT_FOR_GRADING';
      } else if (activeEntity.status === InternshipStatus.COMPLETED) {
        nextAction = 'DONE';
      }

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

      activeInternship = {
        id: activeEntity.id,
        status: activeEntity.status,
        startDate: new Date(activeEntity.startDate).toISOString().slice(0, 10),
        endDate: new Date(activeEntity.endDate).toISOString().slice(0, 10),
        totalWorkingDays: daysResult.workingDaysCount,
        companyName: activeEntity.company?.name || 'Belirtilmedi',
        companyIsVerified: Boolean(activeEntity.company?.isVerified),
        nextAction,
        revisionNote,
        employerEvaluationStatus,
        employerTokenExpiresAt,
      };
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

    const history = historyEntities.map((h) => {
      let outcome: string | null = null;
      if (h.status === InternshipStatus.COMPLETED) outcome = 'PASS';
      else if (h.status === InternshipStatus.REJECTED) outcome = 'FAIL';
      return {
        id: h.id,
        status: h.status,
        companyName: h.company?.name || 'Belirtilmedi',
        startDate: new Date(h.startDate).toISOString().slice(0, 10),
        endDate: new Date(h.endDate).toISOString().slice(0, 10),
        outcome,
      };
    });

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

    const activeWindow = terms.find((t) => {
      const s = new Date(t.applicationStart);
      const e = new Date(t.applicationEnd);
      return now >= s && now <= e;
    });

    return {
      activeInternship,
      history,
      announcements: announcements.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        createdAt: a.createdAt,
      })),
      upcomingCalendar: {
        terms: terms.map((t) => ({
          id: t.id,
          termName: t.termName,
          applicationStart: new Date(t.applicationStart).toISOString().slice(0, 10),
          applicationEnd: new Date(t.applicationEnd).toISOString().slice(0, 10),
          internshipStart: new Date(t.internshipStart).toISOString().slice(0, 10),
          internshipEnd: new Date(t.internshipEnd).toISOString().slice(0, 10),
        })),
        holidays: holidays.map((h) => ({
          id: h.id,
          name: h.name,
          date: new Date(h.holidayDate).toISOString().slice(0, 10),
        })),
        activeWindow: activeWindow
          ? {
              termName: activeWindow.termName,
              applicationStart: new Date(activeWindow.applicationStart)
                .toISOString()
                .slice(0, 10),
              applicationEnd: new Date(activeWindow.applicationEnd)
                .toISOString()
                .slice(0, 10),
            }
          : null,
      },
    };
  }
}
