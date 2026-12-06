import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';

export interface StudentInternshipListRecord {
  id: string;
  status: InternshipStatus;
  company: { name: string | null; isVerified: boolean } | null;
  startDate: Date | string;
  endDate: Date | string;
  isRemote: boolean;
  createdAt: Date;
}

export interface StudentInternshipDetailRecord {
  id: string;
  studentId: string;
  departmentId: string;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
  isRemote: boolean;
  isPaidInternship: boolean | null;
  scope: string[] | null;
  scopeOtherNote: string | null;
  academicNote: string | null;
  supervisor: { fullName: string; branch: string; title: string; email: string } | null;
  company: {
    id: string;
    name: string;
    taxNumber: string;
    sgkNumber: string | null;
    city: string | null;
    address: string | null;
    industry: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    isVerified: boolean;
  } | null;
  createdAt: Date;
}

export interface StudentInternshipDocumentRecord {
  id: string;
  documentTypeId: string;
  documentType: { name: string } | null;
  originalFilename: string;
  filePath: string;
  status: string;
  rejectionReason: string | null;
  versionNumber: number;
  uploadedAt: Date;
}

export interface StudentInternshipHistoryRecord {
  id: string;
  fromStatus: InternshipStatus | null;
  toStatus: InternshipStatus;
  reason: string | null;
  changedAt: Date;
}

export interface StudentInternshipEvaluationRecord {
  employerName: string;
  submittedAt: Date;
  grades: Record<string, unknown>;
  comments: string | null;
}

export interface StudentInternshipTokenRecord {
  isUsed: boolean;
  expiresAt: Date;
}

export abstract class IStudentInternshipQueryRepository {
  abstract findForCompanyName(internshipId: string): Promise<StudentInternshipDetailRecord | null>;
  abstract findPage(studentId: string, skip: number, take: number): Promise<{
    items: StudentInternshipListRecord[];
    total: number;
  }>;
  abstract findDetail(internshipId: string): Promise<StudentInternshipDetailRecord | null>;
  abstract findHolidays(departmentId: string): Promise<Array<{ holidayDate: Date }>>;
  abstract findDocuments(internshipId: string): Promise<StudentInternshipDocumentRecord[]>;
  abstract findStatusHistory(internshipId: string): Promise<StudentInternshipHistoryRecord[]>;
  abstract findEvaluation(internshipId: string): Promise<StudentInternshipEvaluationRecord | null>;
  abstract findLatestEvaluationToken(
    internshipId: string,
    tokenType: EmployerTokenType,
  ): Promise<StudentInternshipTokenRecord | null>;
  findSgkStatus?(internshipId: string): Promise<string | null>;
}
