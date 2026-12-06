import { ISgkTrackingRepository } from '../../ports/sgk-tracking.repository.port';
import {
  ISgkRecordsWorkbookExporter,
  SgkRecordExportRow,
} from '../../ports/sgk-records-workbook-exporter.port';

export class ExportSgkRecordsUseCase {
  constructor(
    private readonly sgkTrackingRepository: ISgkTrackingRepository,
    private readonly workbookExporter: ISgkRecordsWorkbookExporter,
  ) {}

  async execute(departmentId: string): Promise<Buffer> {
    const projections = await this.sgkTrackingRepository.findAllByDepartmentWithProjection(departmentId);
    const rows: SgkRecordExportRow[] = projections.map((row) => ({
      studentName: row.studentName,
      studentNumber: row.studentNumber,
      tcKimlik: row.tcKimlik,
      companyName: row.companyName,
      taxNumber: row.taxNumber,
      sgkNumber: row.sgkNumber,
      startDate: row.startDate,
      endDate: row.endDate,
      status: row.record.status,
    }));
    return this.workbookExporter.export(rows);
  }
}
