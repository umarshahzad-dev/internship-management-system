import { Company } from '../../domain/entities/company.entity';
import { DocumentType } from '../../domain/entities/document-type.entity';
import { EmployerEvaluation } from '../../domain/entities/employer-evaluation.entity';
import { EmployerToken } from '../../domain/entities/employer-token.entity';
import { InternshipStatusHistory } from '../../domain/entities/internship-status-history.entity';
import { Internship } from '../../domain/entities/internship.entity';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { UserRole } from '../../domain/value-objects/role.vo';

export interface OutboxNotificationInput {
  recipientUserId?: string | null;
  recipientEmail: string;
  subject: string;
  body: string;
  linkRoute?: string | null;
}

export interface UserContactSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface DepartmentInternshipRules {
  minInternshipDays: number;
  maxInternshipDays: number;
}

export interface AuditLogEntryInput {
  userId: string;
  userRole: UserRole;
  method: string;
  path: string;
  payload: Record<string, unknown>;
  ipAddress: string;
  statusCode: number;
}

export interface ScannedSicilFisiDocumentInput {
  internshipId: string;
  departmentId: string;
  filePath: string;
  originalFilename: string;
}

export interface IUnitOfWorkContext {
  internships: {
    findByIdForUpdate(id: string): Promise<Internship | null>;
    findActiveByStudent(studentId: string): Promise<Internship[]>;
    findContactEmails?(
      internshipId: string,
      companyId: string,
    ): Promise<{ supervisorEmail: string | null; companyContactEmail: string | null }>;
    create(internship: Internship): Promise<Internship>;
    update(internship: Internship): Promise<Internship>;
  };
  statusHistory: {
    create(history: InternshipStatusHistory): Promise<InternshipStatusHistory>;
  };
  documentTypes: {
    findByDepartment(departmentId: string): Promise<DocumentType[]>;
  };
  applicationDocuments: {
    findUploadedDocumentTypeIds(
      internshipId: string,
      documentTypeIds: string[],
    ): Promise<string[]>;
    findAcceptedDocumentTypeIds(internshipId: string): Promise<string[]>;
    recordScannedSicilFisi?(input: ScannedSicilFisiDocumentInput): Promise<void>;
  };
  dailyLogs?: {
    countOutsideDateRange(
      internshipId: string,
      startDate: Date,
      endDate: Date,
    ): Promise<number>;
  };
  holidays: {
    findDatesByDepartment(departmentId: string): Promise<Date[]>;
  };
  departments: {
    findRulesById(id: string): Promise<DepartmentInternshipRules | null>;
  };
  users: {
    lockById(id: string): Promise<void>;
    findContactById(id: string): Promise<UserContactSummary | null>;
    findActiveContactsByDepartmentAndRole(
      departmentId: string,
      role: UserRole,
    ): Promise<UserContactSummary[]>;
  };
  sgkTracking: {
    findByInternship(internshipId: string): Promise<SgkTracking | null>;
    createIfNotExists(sgk: SgkTracking): Promise<void>;
  };
  employerTokens: {
    findByTokenHashForUpdate(tokenHash: string): Promise<EmployerToken | null>;
    countCreatedOnOrAfter?(internshipId: string, since: Date): Promise<number>;
    create?(token: EmployerToken): Promise<void>;
    consumeByTokenHash(tokenHash: string, now: Date): Promise<void>;
    consumeUnusedForInternship(
      internshipId: string,
      now: Date,
      tokenType?: EmployerTokenType,
    ): Promise<void>;
  };
  companies: {
    findByIdForUpdate(id: string): Promise<Company | null>;
    findContactEmail?(id: string): Promise<string | null>;
    update(company: Company): Promise<Company>;
  };
  employerEvaluations: {
    findActiveByInternship(internshipId: string): Promise<EmployerEvaluation | null>;
    supersede(
      id: string,
      supersededBy: string,
      reason: string,
      now: Date,
    ): Promise<void>;
    create(evaluation: EmployerEvaluation): Promise<EmployerEvaluation>;
  };
  outbox: {
    enqueue(notification: OutboxNotificationInput): Promise<void>;
  };
  auditLogs?: {
    create(entry: AuditLogEntryInput): Promise<void>;
  };
}

export abstract class IUnitOfWork {
  abstract runInTransaction<T>(
    work: (uow: IUnitOfWorkContext) => Promise<T>,
  ): Promise<T>;
}
