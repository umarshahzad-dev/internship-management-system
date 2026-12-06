import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentLogbookSubmissionInternshipRecord {
  id: string;
  studentId: string;
  departmentId: string | null;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
}

export interface StudentLogbookSubmissionHolidayRecord {
  holidayDate: Date;
}

export interface StudentLogbookSubmissionLogRecord {
  logDate: Date | string;
}

export abstract class IStudentLogbookSubmissionRepository {
  abstract findInternship(id: string): Promise<StudentLogbookSubmissionInternshipRecord | null>;
  abstract findHolidays(departmentId: string | null): Promise<StudentLogbookSubmissionHolidayRecord[]>;
  abstract findDailyLogs(internshipId: string): Promise<StudentLogbookSubmissionLogRecord[]>;
}
