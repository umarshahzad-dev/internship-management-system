import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicArchiveInternshipRecord {
  id: string;
  departmentId: string;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
  academicFinalizedAt: Date | null;
  academicNote: string | null;
  student: {
    firstName: string;
    lastName: string;
    studentNumber: string | null;
  };
  company: { name: string };
}

export interface AcademicArchiveDocumentRecord {
  id: string;
  filePath: string | null;
  documentType: { name: string } | null;
}

export interface AcademicArchiveEvaluationRecord {
  scannedSicilFisiPath: string | null;
}

export abstract class IAcademicArchiveZipQueryRepository {
  abstract findInternshipWithStudentAndCompany(id: string): Promise<AcademicArchiveInternshipRecord | null>;
  abstract findDocuments(internshipId: string): Promise<AcademicArchiveDocumentRecord[]>;
  abstract findEvaluation(internshipId: string): Promise<AcademicArchiveEvaluationRecord | null>;
}
