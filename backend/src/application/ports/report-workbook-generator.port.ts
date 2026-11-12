import type { AdminReportData } from './report.repository.port';

export const REPORT_WORKBOOK_GENERATOR = Symbol('REPORT_WORKBOOK_GENERATOR');

export interface ReportWorkbookGeneratorPort {
  generate(type: string, data: AdminReportData): Promise<Buffer>;
}
