import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface StudentApplicationDraftStudentRecord {
  id: string;
  departmentId: string | null;
}

export interface StudentApplicationDraftCompanyRecord {
  id: string;
}

export interface NewStudentApplicationDraftCompany {
  name: string;
  taxNumber: string;
  sgkNumber: string | null;
  city: string;
  address: string;
  industry: string;
  contactPhone: string | null;
  contactEmail: string;
  website: string | null;
  isVerified: boolean;
  createdByStudentId: string;
}

export interface StudentApplicationDraftInternshipRecord {
  id: string;
  departmentId: string;
  studentId: string;
  companyId: string;
  status: InternshipStatus;
  startDate: Date | string;
  endDate: Date | string;
  isRemote: boolean;
  isPaidInternship: boolean;
  scope: string[] | null;
  scopeOtherNote: string | null;
  supervisor: { fullName: string; branch: string; title: string; email: string } | null;
  locked: boolean;
}

export interface StudentApplicationDraftHolidayRecord {
  holidayDate: Date;
}

export interface StudentApplicationDraftDepartmentRules {
  minInternshipDays: number | null;
  maxInternshipDays: number | null;
}

export abstract class IStudentApplicationDraftRepository {
  abstract findActiveInternship(
    studentId: string,
    statuses: readonly InternshipStatus[],
  ): Promise<{ id: string } | null>;
  abstract findStudent(id: string): Promise<StudentApplicationDraftStudentRecord | null>;
  abstract findInternship(id: string): Promise<StudentApplicationDraftInternshipRecord | null>;
  abstract findCompanyByTaxNumber(taxNumber: string): Promise<StudentApplicationDraftCompanyRecord | null>;
  abstract createCompany(data: NewStudentApplicationDraftCompany): StudentApplicationDraftCompanyRecord;
  abstract saveCompany(company: StudentApplicationDraftCompanyRecord): Promise<unknown>;
  abstract findHolidays(departmentId: string): Promise<StudentApplicationDraftHolidayRecord[]>;
  abstract findDepartmentRules(departmentId: string): Promise<StudentApplicationDraftDepartmentRules | null>;
  abstract countDailyLogsOutsideDateRange(
    internshipId: string,
    start: Date,
    end: Date,
  ): Promise<number>;
  abstract createInternship(
    data: Omit<StudentApplicationDraftInternshipRecord, 'id'>,
  ): StudentApplicationDraftInternshipRecord;
  abstract saveInternship(
    internship: StudentApplicationDraftInternshipRecord,
  ): Promise<StudentApplicationDraftInternshipRecord>;
  runLockedDraftCreation?(
    studentId: string,
    activeStatuses: readonly InternshipStatus[],
    work: (
      checkActive: () => Promise<boolean>,
      persistDraft: (data: Omit<StudentApplicationDraftInternshipRecord, 'id'>) => Promise<string>,
    ) => Promise<string>,
  ): Promise<string>;
}
