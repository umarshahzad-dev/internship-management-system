import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { AcademicCalendarEntity } from '../../infrastructure/database/entities/academic-calendar.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';

export type StudentDashboardNextAction =
  | 'UPLOAD_DOCUMENTS'
  | 'REVISION_REQUIRED'
  | 'WAIT_FOR_COMMISSION'
  | 'WAIT_FOR_SGK'
  | 'LOGBOOK_READY'
  | 'START_LOGGING'
  | 'WAIT_FOR_GRADING'
  | 'WAIT_FOR_EMPLOYER'
  | 'DONE';

export function getStudentDashboardNextAction(
  status: InternshipStatus,
  filledLogsCount: number,
  workingDaysCount: number,
  hasEvaluation: boolean,
): StudentDashboardNextAction {
  if (status === InternshipStatus.REVISION_REQUESTED) return 'REVISION_REQUIRED';
  if (status === InternshipStatus.DRAFT) return 'UPLOAD_DOCUMENTS';
  if (status === InternshipStatus.PENDING_COMMISSION) return 'WAIT_FOR_COMMISSION';
  if (status === InternshipStatus.APPROVED_PENDING_SGK) return 'WAIT_FOR_SGK';
  if (status === InternshipStatus.ONGOING) {
    return filledLogsCount >= workingDaysCount && workingDaysCount > 0
      ? 'LOGBOOK_READY'
      : 'START_LOGGING';
  }
  if (
    status === InternshipStatus.PENDING_EVALUATION ||
    status === InternshipStatus.EVALUATION
  ) {
    return hasEvaluation ? 'WAIT_FOR_GRADING' : 'WAIT_FOR_EMPLOYER';
  }
  if (status === InternshipStatus.GRADED) return 'WAIT_FOR_GRADING';
  if (status === InternshipStatus.COMPLETED) return 'DONE';
  return 'UPLOAD_DOCUMENTS';
}

export function mapStudentDashboardActiveInternship(
  internship: InternshipEntity,
  workingDaysCount: number,
  nextAction: StudentDashboardNextAction,
  revisionNote: string | null,
  employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null,
  employerTokenExpiresAt: string | null,
): Record<string, unknown> {
  return {
    id: internship.id,
    status: internship.status,
    startDate: new Date(internship.startDate).toISOString().slice(0, 10),
    endDate: new Date(internship.endDate).toISOString().slice(0, 10),
    totalWorkingDays: workingDaysCount,
    companyName: internship.company?.name || 'Belirtilmedi',
    companyIsVerified: Boolean(internship.company?.isVerified),
    nextAction,
    revisionNote,
    employerEvaluationStatus,
    employerTokenExpiresAt,
  };
}

export function mapStudentDashboardHistory(internships: InternshipEntity[]) {
  return internships.map((internship) => {
    let outcome: string | null = null;
    if (internship.status === InternshipStatus.COMPLETED) outcome = 'PASS';
    else if (internship.status === InternshipStatus.REJECTED) outcome = 'FAIL';
    return {
      id: internship.id,
      status: internship.status,
      companyName: internship.company?.name || 'Belirtilmedi',
      startDate: new Date(internship.startDate).toISOString().slice(0, 10),
      endDate: new Date(internship.endDate).toISOString().slice(0, 10),
      outcome,
    };
  });
}

export function mapStudentDashboardCalendar(
  terms: AcademicCalendarEntity[],
  holidays: HolidayEntity[],
  now: Date,
) {
  const activeWindow = terms.find((term) => {
    const start = new Date(term.applicationStart);
    const end = new Date(term.applicationEnd);
    return now >= start && now <= end;
  });

  return {
    terms: terms.map((term) => ({
      id: term.id,
      termName: term.termName,
      applicationStart: new Date(term.applicationStart).toISOString().slice(0, 10),
      applicationEnd: new Date(term.applicationEnd).toISOString().slice(0, 10),
      internshipStart: new Date(term.internshipStart).toISOString().slice(0, 10),
      internshipEnd: new Date(term.internshipEnd).toISOString().slice(0, 10),
    })),
    holidays: holidays.map((holiday) => ({
      id: holiday.id,
      name: holiday.name,
      date: new Date(holiday.holidayDate).toISOString().slice(0, 10),
    })),
    activeWindow: activeWindow
      ? {
          termName: activeWindow.termName,
          applicationStart: new Date(activeWindow.applicationStart).toISOString().slice(0, 10),
          applicationEnd: new Date(activeWindow.applicationEnd).toISOString().slice(0, 10),
        }
      : null,
  };
}
