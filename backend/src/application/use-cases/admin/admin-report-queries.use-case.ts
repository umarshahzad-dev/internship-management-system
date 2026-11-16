import { IReportRepository } from '../../ports/report.repository.port';

export class AdminReportQueriesUseCase {
  constructor(private readonly reports: IReportRepository) {}

  historicalTerms() {
    return this.reports.getHistoricalTerms();
  }

  internships(filters: {
    status?: string;
    departmentId?: string;
    termId?: string;
    term?: string;
    page?: number;
    pageSize?: number;
  }) {
    return this.reports.getAdminInternships(filters);
  }

  internshipDetail(id: string) {
    return this.reports.getAdminInternshipDetail(id);
  }
}
