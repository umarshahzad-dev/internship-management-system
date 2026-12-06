import type { AdminReportData } from './report.repository.port';

export abstract class IReportWorkbookGenerator {
  abstract generate(type: string, data: AdminReportData): Promise<Buffer>;
}

export type ReportWorkbookGeneratorPort = IReportWorkbookGenerator;
