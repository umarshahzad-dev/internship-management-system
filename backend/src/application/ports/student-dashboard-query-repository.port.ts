import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentDashboardStudentRecord {
  id: string;
  departmentId: string | null;
}

export interface StudentDashboardInternshipRecord {
  id: string;
  status: InternshipStatus;
  startDate: Date;
  endDate: Date;
  academicNote?: string | null;
  company?: { name?: string | null; isVerified?: boolean | null } | null;
}

export interface StudentDashboardHistoryRecord extends StudentDashboardInternshipRecord {}

export interface StudentDashboardAnnouncementRecord {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
}

export interface StudentDashboardTermRecord {
  id: string;
  termName: string;
  applicationStart: Date;
  applicationEnd: Date;
  internshipStart: Date;
  internshipEnd: Date;
}

export interface StudentDashboardHolidayRecord {
  id: string;
  name: string;
  holidayDate: Date;
}

export interface StudentDashboardRevisionRecord {
  reason: string | null;
}

export interface StudentDashboardStatusTransitionRecord {
  fromStatus: InternshipStatus | null;
  toStatus: InternshipStatus;
  reason: string | null;
}

export interface StudentDashboardEmployerTokenRecord {
  expiresAt: Date;
  isUsed: boolean;
}

export abstract class IStudentDashboardQueryRepository {
  abstract findStudent(id: string): Promise<StudentDashboardStudentRecord | null>;
  abstract findActiveInternship(
    studentId: string,
    statuses: readonly InternshipStatus[],
  ): Promise<StudentDashboardInternshipRecord | null>;
  abstract findWorkingHolidays(departmentId: string | null): Promise<StudentDashboardHolidayRecord[]>;
  abstract countDailyLogs(internshipId: string): Promise<number>;
  abstract findEvaluation(internshipId: string): Promise<{ id: string } | null>;
  abstract findLatestRevision(internshipId: string): Promise<StudentDashboardRevisionRecord | null>;
  abstract findLatestStatusTransition?(
    internshipId: string,
  ): Promise<StudentDashboardStatusTransitionRecord | null>;
  abstract findLatestEvaluationToken(internshipId: string): Promise<StudentDashboardEmployerTokenRecord | null>;
  abstract findHistory(
    studentId: string,
    statuses: readonly InternshipStatus[],
  ): Promise<StudentDashboardHistoryRecord[]>;
  abstract findActiveAnnouncements(
    departmentId: string | null,
  ): Promise<StudentDashboardAnnouncementRecord[]>;
  abstract findCalendarTerms(): Promise<StudentDashboardTermRecord[]>;
  abstract findCalendarHolidays(departmentId: string | null): Promise<StudentDashboardHolidayRecord[]>;
}
