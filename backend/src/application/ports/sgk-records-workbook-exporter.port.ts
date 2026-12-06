import { SgkStatus } from '../../domain/enums/sgk-status.enum';

export interface SgkRecordExportRow {
  studentName?: string | null;
  studentNumber?: string | null;
  tcKimlik?: string | null;
  companyName?: string | null;
  taxNumber?: string | null;
  sgkNumber?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status: SgkStatus;
}

export abstract class ISgkRecordsWorkbookExporter {
  abstract export(rows: SgkRecordExportRow[]): Promise<Buffer>;
}
