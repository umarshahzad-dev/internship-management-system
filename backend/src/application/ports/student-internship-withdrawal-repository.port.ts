import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentInternshipWithdrawalRecord {
  id: string;
  studentId: string;
  status: InternshipStatus;
  locked: boolean;
}

export interface StudentInternshipWithdrawalHistory {
  internshipId: string;
  fromStatus: InternshipStatus;
  toStatus: InternshipStatus;
  reason: string;
  changedBy: string;
  changedAt: Date;
}

export abstract class IStudentInternshipWithdrawalRepository {
  abstract findInternship(id: string): Promise<StudentInternshipWithdrawalRecord | null>;
  abstract saveWithdrawal(
    internship: StudentInternshipWithdrawalRecord,
    history: StudentInternshipWithdrawalHistory,
  ): Promise<void>;
}
