import type { AdminReportData } from './report.repository.port';

export const ADMIN_REPORT_WORKBOOK_GENERATOR = Symbol('ADMIN_REPORT_WORKBOOK_GENERATOR');

export interface AdminReportWorkbookGeneratorPort {
  generate(data: AdminReportData): Promise<Buffer>;
}
