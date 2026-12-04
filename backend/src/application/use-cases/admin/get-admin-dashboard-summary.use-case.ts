import { DomainException } from '../../../common/exceptions/domain.exception';
import { AdminDashboardSummary, IReportRepository } from '../../ports/report.repository.port';

export class GetAdminDashboardSummaryUseCase {
  constructor(private readonly reports: IReportRepository) {}
  execute(role: string, departmentId?: string): Promise<AdminDashboardSummary> { if (role !== 'ADMIN') throw new DomainException('FORBIDDEN', 'Only administrators can view global statistics'); return this.reports.getAdminDashboardSummary(departmentId); }
}
