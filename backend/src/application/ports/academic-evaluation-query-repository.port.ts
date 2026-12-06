import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicEvaluationInternshipRecord {
  id: string;
  departmentId: string;
  startDate: Date | string;
  endDate: Date | string;
  status: InternshipStatus;
  employerApprovalIp: string | null;
  student: {
    firstName: string;
    lastName: string;
    studentNumber: string | null;
  };
  company: { name: string };
  department: { name: string } | null;
}

export interface AcademicEvaluationLogRecord {
  id: string;
  logDate: Date | string;
  content: string;
  attachmentStorageKey: string | null;
  revisionRequested: boolean;
}

export interface AcademicEvaluationRecord {
  method: string;
  employerName: string | null;
  grades: unknown;
  submittedAt: Date | null;
  scannedSicilFisiPath: string | null;
}

export interface AcademicEvaluationDocumentRecord {
  id: string;
  documentType: { name: string } | null;
}

export abstract class IAcademicEvaluationQueryRepository {
  abstract findInternshipWithDetails(
    id: string,
  ): Promise<AcademicEvaluationInternshipRecord | null>;
  abstract findInternship(id: string): Promise<Pick<AcademicEvaluationInternshipRecord, 'id' | 'departmentId'> | null>;
  abstract findLogs(internshipId: string): Promise<AcademicEvaluationLogRecord[]>;
  abstract findEvaluation(internshipId: string): Promise<AcademicEvaluationRecord | null>;
  abstract findDocuments(internshipId: string): Promise<AcademicEvaluationDocumentRecord[]>;
}
