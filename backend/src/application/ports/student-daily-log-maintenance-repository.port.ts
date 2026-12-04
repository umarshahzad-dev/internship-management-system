import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentDailyLogInternshipRecord {
  id: string;
  studentId: string;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
}

export interface StudentDailyLogRecord {
  id: string;
  internshipId: string;
  logDate: Date | string;
  department: string | null;
  content: string;
  attachmentStorageKey: string | null;
  revisionFlagged: boolean;
  revisionRequested: boolean;
  revisionNote: string | null;
}

export interface StudentDailyLogWithInternship extends StudentDailyLogRecord {
  internship: StudentDailyLogInternshipRecord;
}

export interface NewStudentDailyLog {
  internshipId: string;
  logDate: Date;
  department: string | null;
  content: string;
  attachmentStorageKey: string | null;
  revisionFlagged: boolean;
  revisionRequested: boolean;
}

export abstract class IStudentDailyLogMaintenanceRepository {
  abstract findInternship(id: string): Promise<StudentDailyLogInternshipRecord | null>;
  abstract findByInternshipAndDate(
    internshipId: string,
    logDate: Date,
  ): Promise<StudentDailyLogRecord | null>;
  abstract create(log: NewStudentDailyLog): StudentDailyLogRecord;
  abstract save(log: StudentDailyLogRecord): Promise<StudentDailyLogRecord>;
  abstract findByIdWithInternship(id: string): Promise<StudentDailyLogWithInternship | null>;
  abstract deleteById(id: string): Promise<void>;
  abstract isInLogbookRevision?(internshipId: string): Promise<boolean>;
}
