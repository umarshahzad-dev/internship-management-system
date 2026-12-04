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
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı');
    }

    // 1. Fetch independent dashboard slices concurrently and query department holidays once
    const [activeEntity, historyEntities, announcements, terms, holidays] = await Promise.all([
      this.dashboardRepository.findActiveInternship(studentId, ACTIVE_STATUSES),
      this.dashboardRepository.findHistory(studentId, [
        InternshipStatus.COMPLETED,
        InternshipStatus.REJECTED,
        InternshipStatus.CANCELLED,
        InternshipStatus.WITHDRAWN,
      ]),
      this.dashboardRepository.findActiveAnnouncements(student.departmentId),
      this.dashboardRepository.findCalendarTerms(),
      this.dashboardRepository.findCalendarHolidays(student.departmentId),
    ]);

    let activeInternship: Record<string, unknown> | null = null;
    const now = this.dateProvider.now();

    if (activeEntity) {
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

      const [filledLogsCount, evaluation, lastRevHistory, latestTransition, latestToken] =
        await Promise.all([
          activeEntity.status === InternshipStatus.ONGOING
            ? this.dashboardRepository.countDailyLogs(activeEntity.id)
            : Promise.resolve(0),
          activeEntity.status === InternshipStatus.PENDING_EVALUATION ||
          activeEntity.status === InternshipStatus.EVALUATION
            ? this.dashboardRepository.findEvaluation(activeEntity.id)
            : Promise.resolve(null),
          !activeEntity.academicNote && activeEntity.status === InternshipStatus.REVISION_REQUESTED
            ? this.dashboardRepository.findLatestRevision(activeEntity.id)
            : Promise.resolve(null),
          activeEntity.status === InternshipStatus.ONGOING &&
          this.dashboardRepository.findLatestStatusTransition
            ? this.dashboardRepository.findLatestStatusTransition(activeEntity.id)
            : Promise.resolve(null),
          this.dashboardRepository.findLatestEvaluationToken(activeEntity.id),
        ]);

      const hasEvaluation = Boolean(evaluation);
      const nextAction = getStudentDashboardNextAction(
        activeEntity.status,
        filledLogsCount,
        daysResult.workingDaysCount,
        hasEvaluation,
      );

      // Revision note if REVISION_REQUESTED or logbook-revision ONGOING
      let revisionNote: string | null =
        activeEntity.academicNote ?? lastRevHistory?.reason ?? null;

      let isLogbookRevision = false;
      let logbookRevisionReason: string | null = null;
      if (
        activeEntity.status === InternshipStatus.ONGOING &&
        latestTransition &&
        latestTransition.toStatus === InternshipStatus.ONGOING &&
        (latestTransition.fromStatus === InternshipStatus.PENDING_EVALUATION ||
          latestTransition.fromStatus === InternshipStatus.EVALUATION)
      ) {
        isLogbookRevision = true;
        logbookRevisionReason =
          latestTransition.reason ?? activeEntity.academicNote ?? null;
        revisionNote = revisionNote ?? logbookRevisionReason;
      }

      let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
      let employerTokenExpiresAt: string | null = null;

      if (hasEvaluation) {
        employerEvaluationStatus = 'SUBMITTED';
      } else if (latestToken) {
        employerTokenExpiresAt = latestToken.expiresAt.toISOString();
        if (!latestToken.isUsed) {
          employerEvaluationStatus =
            new Date(latestToken.expiresAt) < now ? 'EXPIRED' : 'PENDING';
        }
      }
      if (latestToken && !employerTokenExpiresAt) {
        employerTokenExpiresAt = latestToken.expiresAt.toISOString();
      }

      activeInternship = mapStudentDashboardActiveInternship(
        activeEntity,
        daysResult.workingDaysCount,
        nextAction,
        revisionNote,
        employerEvaluationStatus,
        employerTokenExpiresAt,
        isLogbookRevision,
        logbookRevisionReason,
      );
    }

    const history = mapStudentDashboardHistory(historyEntities);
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
