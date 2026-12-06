import type { AdminReportData } from './report.repository.port';

export abstract class IAdminReportWorkbookGenerator {
  abstract generate(data: AdminReportData): Promise<Buffer>;
}

export type AdminReportWorkbookGeneratorPort = IAdminReportWorkbookGenerator;
