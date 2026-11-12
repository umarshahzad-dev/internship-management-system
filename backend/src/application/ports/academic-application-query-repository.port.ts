import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface AcademicApplicationStudentRecord {
  id: string;
  firstName: string;
  lastName: string;
  studentNumber: string | null;
  email: string;
}

export interface AcademicApplicationCompanyRecord {
  id: string;
  name: string;
  taxNumber: string | null;
  sgkNumber: string | null;
  city: string | null;
  contactEmail: string | null;
}

export interface AcademicApplicationInternshipRecord {
  id: string;
  departmentId: string;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
  createdAt: Date;
  updatedAt: Date;
  student: AcademicApplicationStudentRecord;
  company: AcademicApplicationCompanyRecord;
}

export interface AcademicApplicationDocumentRecord {
  id: string;
  documentTypeId: string;
  documentType: { name: string } | null;
  originalFilename: string;
  status: ApplicationDocumentStatus;
  versionNumber: number;
  rejectionReason: string | null;
}

export interface AcademicApplicationStatusHistoryRecord {
  fromStatus: InternshipStatus;
  toStatus: InternshipStatus;
  reason: string | null;
  changedAt: Date;
}

export abstract class IAcademicApplicationQueryRepository {
  abstract findInternshipWithDetails(id: string): Promise<AcademicApplicationInternshipRecord | null>;
  abstract findDocuments(internshipId: string): Promise<AcademicApplicationDocumentRecord[]>;
  abstract findStatusHistory(internshipId: string): Promise<AcademicApplicationStatusHistoryRecord[]>;
}
