import { DocumentSource } from '../../domain/enums/document-source.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentInternshipSubmissionRecord {
  id: string;
  studentId: string;
  departmentId: string;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
  isPaidInternship: boolean;
}

export interface StudentInternshipSubmissionDocumentTypeRecord {
  id: string;
  name: string;
  source: DocumentSource;
}

export interface StudentInternshipSubmissionDocumentRecord {
  documentTypeId: string;
}

export interface StudentInternshipSubmissionHolidayRecord {
  holidayDate: Date;
}

export interface StudentInternshipSubmissionDepartmentRules {
  minInternshipDays: number | null;
  maxInternshipDays: number | null;
}

export abstract class IStudentInternshipSubmissionQueryRepository {
  abstract findInternship(id: string): Promise<StudentInternshipSubmissionRecord | null>;
  abstract findRequiredDocumentTypes(
    departmentId: string,
  ): Promise<StudentInternshipSubmissionDocumentTypeRecord[]>;
  abstract findUploadedDocuments(internshipId: string): Promise<StudentInternshipSubmissionDocumentRecord[]>;
  abstract findHolidays(departmentId: string): Promise<StudentInternshipSubmissionHolidayRecord[]>;
  abstract findDepartmentRules(departmentId: string): Promise<StudentInternshipSubmissionDepartmentRules | null>;
}
