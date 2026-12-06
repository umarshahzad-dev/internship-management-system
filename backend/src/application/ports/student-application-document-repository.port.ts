import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentApplicationDocumentInternshipRecord {
  id: string;
  studentId: string;
  status: InternshipStatus;
  locked?: boolean;
}

export interface StudentApplicationDocumentTypeRecord {
  id: string;
}

export interface StudentApplicationDocumentRecord {
  id: string;
  internshipId: string;
  documentTypeId: string;
  filePath: string;
  originalFilename: string;
  status: ApplicationDocumentStatus;
  rejectionReason: string | null;
  versionNumber: number;
  uploadedAt: Date;
}

export interface NewStudentApplicationDocument {
  internshipId: string;
  documentTypeId: string;
  filePath: string;
  originalFilename: string;
  status: ApplicationDocumentStatus;
  rejectionReason: string | null;
  versionNumber: number;
  uploadedAt: Date;
}

export abstract class IStudentApplicationDocumentRepository {
  abstract findInternship(id: string): Promise<StudentApplicationDocumentInternshipRecord | null>;
  abstract findDocumentType(id: string): Promise<StudentApplicationDocumentTypeRecord | null>;
  abstract findLatestDocument(internshipId: string, documentTypeId: string): Promise<Pick<StudentApplicationDocumentRecord, 'versionNumber'> | null>;
  abstract createDocument(data: NewStudentApplicationDocument): StudentApplicationDocumentRecord;
  abstract saveDocument(document: StudentApplicationDocumentRecord): Promise<unknown>;
  abstract findDocument(id: string, internshipId: string): Promise<Pick<StudentApplicationDocumentRecord, 'id' | 'filePath'> | null>;
  abstract deleteDocument(id: string): Promise<void>;
}
