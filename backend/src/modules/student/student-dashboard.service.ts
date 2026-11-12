import { Injectable } from '@nestjs/common';
import { IStudentDashboardQueryRepository } from '../../application/ports/student-dashboard-query-repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import {
  getStudentDashboardNextAction,
  mapStudentDashboardActiveInternship,
  mapStudentDashboardCalendar,
  mapStudentDashboardHistory,
} from './student-dashboard.mapper';
import { ACTIVE_STATUSES } from './student-active-statuses';

@Injectable()
export class StudentDashboardService {
  constructor(
    private readonly dashboardRepository: IStudentDashboardQueryRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getDashboard(studentId: string) {
    const student = await this.dashboardRepository.findStudent(studentId);
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı', 404);
    }

    // 1. Active Internship
    const activeEntity = await this.dashboardRepository.findActiveInternship(studentId, ACTIVE_STATUSES);

    let activeInternship: Record<string, unknown> | null = null;
    const now = this.dateProvider.now();

    if (activeEntity) {
      // Holidays
      const holidays = await this.dashboardRepository.findWorkingHolidays(student.departmentId);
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
        filledLogsCount = await this.dashboardRepository.countDailyLogs(activeEntity.id);
      } else if (
        activeEntity.status === InternshipStatus.PENDING_EVALUATION ||
        activeEntity.status === InternshipStatus.EVALUATION
      ) {
        const evaluation = await this.dashboardRepository.findEvaluation(activeEntity.id);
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
        const lastRevHistory = await this.dashboardRepository.findLatestRevision(activeEntity.id);
        revisionNote = lastRevHistory?.reason ?? null;
      }

      // Employer evaluation token status
      const latestToken = await this.dashboardRepository.findLatestEvaluationToken(activeEntity.id);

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
    const historyEntities = await this.dashboardRepository.findHistory(studentId, [
          InternshipStatus.COMPLETED,
          InternshipStatus.REJECTED,
          InternshipStatus.CANCELLED,
          InternshipStatus.WITHDRAWN,
        ]);

    const history = mapStudentDashboardHistory(historyEntities);

    // 3. Announcements (Global + Student Department)
    const announcements = await this.dashboardRepository.findActiveAnnouncements(student.departmentId);

    // 4. Upcoming Calendar
    const terms = await this.dashboardRepository.findCalendarTerms();

    const holidays = await this.dashboardRepository.findCalendarHolidays(student.departmentId);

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
