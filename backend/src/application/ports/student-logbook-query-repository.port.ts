export interface StudentLogbookInternshipRecord {
  id: string;
  studentId: string;
  departmentId: string | null;
  startDate: Date | string;
  endDate: Date | string;
}

export interface StudentDailyLogRecord {
  id: string;
  logDate: Date | string;
  revisionFlagged: boolean;
  revisionRequested: boolean;
  revisionNote: string | null;
  department: string | null;
  content: string | null;
  attachmentStorageKey: string | null;
}

export abstract class IStudentLogbookQueryRepository {
  abstract findInternship(internshipId: string): Promise<StudentLogbookInternshipRecord | null>;
  abstract findHolidays(departmentId: string | null): Promise<Array<{ holidayDate: Date }>>;
  abstract findDailyLogs(internshipId: string): Promise<StudentDailyLogRecord[]>;
}
