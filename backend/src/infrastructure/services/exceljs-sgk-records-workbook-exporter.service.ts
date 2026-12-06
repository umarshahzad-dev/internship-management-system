import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import {
  ISgkRecordsWorkbookExporter,
  SgkRecordExportRow,
} from '../../application/ports/sgk-records-workbook-exporter.port';

const HEADERS = [
  'Öğrenci Adı',
  'Öğrenci Numarası',
  'T.C. Kimlik No',
  'Firma',
  'Vergi No',
  'SGK No',
  'Staj Başlangıç',
  'Staj Bitiş',
  'Durum',
];

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Bekliyor',
  SUBMITTED: 'Gönderildi',
  ACTIVE: 'Aktif',
};

@Injectable()
export class ExcelJsSgkRecordsWorkbookExporter extends ISgkRecordsWorkbookExporter {
  async export(rows: SgkRecordExportRow[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('SGK Kuyruğu');

    sheet.addRow(HEADERS);
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B213F' } };

    rows.forEach((row) => {
      sheet.addRow([
        row.studentName ?? '—',
        row.studentNumber ?? '—',
        row.tcKimlik ?? '—',
        row.companyName ?? '—',
        row.taxNumber ?? '—',
        row.sgkNumber ?? '—',
        row.startDate ?? '—',
        row.endDate ?? '—',
        STATUS_LABELS[row.status] ?? row.status,
      ]);
    });

    HEADERS.forEach((header, index) => {
      const longest = Math.max(
        header.length,
        ...rows.map((row) => {
          const values = [
            row.studentName,
            row.studentNumber,
            row.tcKimlik,
            row.companyName,
            row.taxNumber,
            row.sgkNumber,
            row.startDate,
            row.endDate,
            STATUS_LABELS[row.status] ?? row.status,
          ];
          return String(values[index] ?? '').length;
        }),
      );
      sheet.getColumn(index + 1).width = Math.min(40, Math.max(14, longest + 3));
    });

    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }
}
