export interface AcademicDashboardStats {
  pendingApplications: number;
  pendingEvaluations: number;
  revisionRequested: number;
  activeInternships: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AcademicApplicationListItem {
  id: string;
  studentNumber: string | null;
  studentName: string;
  companyName: string;
  startDate: string;
  endDate: string;
  submittedAt: string | null;
  status: string;
}

export interface AcademicEvaluationListItem {
  internshipId: string;
  studentName: string;
  studentNumber: string | null;
  companyName: string;
  endDate: string;
  employerEvaluationStatus: 'SUBMITTED' | 'PENDING' | 'MANUAL';
  submittedAt: string | null;
}

export interface AcademicStudentListItem {
  id: string;
  studentNumber: string | null;
  fullName: string;
  classYear: string;
  currentInternshipStatus: string | null;
  lastInternshipAt: string | null;
}

export interface AcademicCompanyListItem {
  id: string;
  name: string;
  taxNumber: string;
  sgkNumber: string | null;
  city: string | null;
}

export interface AcademicArchiveListItem {
  id: string;
  studentNumber: string | null;
  studentName: string;
  companyName: string;
  startDate: string;
  endDate: string;
  status: string;
  result: 'PASS' | 'FAIL';
  finalizedAt: string | null;
  academicNote: string | null;
}

export abstract class IAcademicRepository {
  abstract getDashboardStats(departmentId: string): Promise<AcademicDashboardStats>;

  abstract findApplications(
    departmentId: string,
    params: { status?: string; search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicApplicationListItem>>;

  abstract findEvaluations(
    departmentId: string,
    params: { status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicEvaluationListItem>>;

  abstract findStudentsRoster(
    departmentId: string,
    params: { search?: string; status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicStudentListItem>>;

  abstract findCompanies(
    departmentId: string,
    params: { search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicCompanyListItem>>;

  abstract findArchive(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicArchiveListItem>>;

  abstract findArchiveForExport(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string; maxRows?: number },
  ): Promise<AcademicArchiveListItem[]>;
}
