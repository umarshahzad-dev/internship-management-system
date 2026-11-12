import { DomainException } from '../../../common/exceptions/domain.exception';
import type { AdminReportWorkbookGeneratorPort } from '../../ports/admin-report-workbook-generator.port';
import type { IReportRepository } from '../../ports/report.repository.port';

export class GenerateAdminReportUseCase {
  constructor(
    private readonly reports: IReportRepository,
    private readonly workbookGenerator: AdminReportWorkbookGeneratorPort,
  ) {}

  async execute(role: string, departmentId?: string, termId?: string): Promise<Buffer> {
    if (role !== 'ADMIN') {
      throw new DomainException('FORBIDDEN', 'Only administrators can generate reports', 403);
    }

    const data = await this.reports.getAdminReportData(departmentId, termId);
    return this.workbookGenerator.generate(data);
  }
}
