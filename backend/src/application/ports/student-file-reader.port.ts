import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';

export interface StudentFileStudent {
  id: string;
  firstName: string;
  lastName: string;
  studentNumber: string | null;
  tcKimlik: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  departmentId: string | null;
  department: { name: string } | null;
}

export interface StudentFileInternship {
  id: string;
  status: InternshipStatus;
  startDate: Date;
  endDate: Date;
  company: { name: string } | null;
}

export interface StudentFileDocument {
  id: string;
  originalFilename: string;
  uploadedAt: Date;
  documentType: { name: string } | null;
}

export interface StudentFileStatusHistoryEntry {
  fromStatus: InternshipStatus;
  toStatus: InternshipStatus;
  reason: string | null;
  changedAt: Date;
  changedBy: string | null;
}

export interface StudentFileEmployerEvaluation {
  method: EvaluationMethod;
  employerName: string;
  grades: Record<string, unknown>;
  submittedAt: Date;
}

export interface StudentFileFinalGrade {
  letterGrade: string;
  calculatedAt: Date;
  finalScore: number;
}

export interface StudentFileInternshipDetails {
  documents: StudentFileDocument[];
  history: StudentFileStatusHistoryEntry[];
  sgkStatus: SgkStatus | null;
  evaluation: StudentFileEmployerEvaluation | null;
  finalGrade: StudentFileFinalGrade | null;
}

export abstract class IStudentFileReader {
  abstract findStudent(studentId: string): Promise<StudentFileStudent | null>;
  abstract findInternships(studentId: string): Promise<StudentFileInternship[]>;
  abstract findInternshipDetails(internshipId: string): Promise<StudentFileInternshipDetails>;
}

export type StudentFileReaderPort = IStudentFileReader;
