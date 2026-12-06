import {
  AcademicApplicationListItem,
  AcademicArchiveListItem,
  AcademicCompanyListItem,
  AcademicDashboardStats,
  AcademicEvaluationListItem,
  AcademicStudentListItem,
  IAcademicRepository,
  PaginatedResult,
} from '../../ports/academic.repository.port';

export class AcademicOverviewQueryUseCase {
  constructor(private readonly academicRepository: IAcademicRepository) {}

  getDashboard(departmentId: string): Promise<AcademicDashboardStats> {
    return this.academicRepository.getDashboardStats(departmentId);
  }

  listApplications(
    departmentId: string,
    params: { status?: string; search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicApplicationListItem>> {
    return this.academicRepository.findApplications(departmentId, params);
  }

  listEvaluations(
    departmentId: string,
    params: { status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicEvaluationListItem>> {
    return this.academicRepository.findEvaluations(departmentId, params);
  }

  listStudents(
    departmentId: string,
    params: { search?: string; status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicStudentListItem>> {
    return this.academicRepository.findStudentsRoster(departmentId, params);
  }

  listCompanies(
    departmentId: string,
    params: { search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicCompanyListItem>> {
    return this.academicRepository.findCompanies(departmentId, params);
  }

  getArchive(
    departmentId: string,
    params: {
      search?: string;
      result?: string;
      termId?: string;
      page: number;
      limit: number;
    },
  ): Promise<PaginatedResult<AcademicArchiveListItem>> {
    return this.academicRepository.findArchive(departmentId, params);
  }
}
