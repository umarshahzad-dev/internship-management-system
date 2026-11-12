import { StudentInternshipSubmissionRecord } from './student-internship-submission-query-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export abstract class IStudentInternshipSubmissionPersistence {
  abstract submit(
    internship: StudentInternshipSubmissionRecord,
    studentId: string,
    previousStatus: InternshipStatus,
    submittedAt: Date,
  ): Promise<void>;
}
