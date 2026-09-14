import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { ISgkTrackingRepository } from '../../ports/sgk-tracking.repository.port';

@Injectable()
export class ExportSgkRecordsUseCase {
  constructor(private readonly sgkTrackingRepository: ISgkTrackingRepository) {}

  async execute(departmentId: string): Promise<Buffer> {
    const projections = await this.sgkTrackingRepository.findAllByDepartmentWithProjection(departmentId);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('SGK Kuyruğu');

    const headers = [
      'Öğrenci Adı',
      'Öğrenci Numarası',
      'Staj Başlangıç',
      'Staj Bitiş',
      'Firma',
      'Vergi No',
      'SGK No',
      'Durum',
    ];

    sheet.addRow(headers);
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B213F' } };

    const statusLabels: Record<string, string> = {
      PENDING: 'Bekliyor',
      SUBMITTED: 'Gönderildi',
      ACTIVE: 'Aktif',
    };

    projections.forEach((row) => {
      sheet.addRow([
        row.studentName ?? '—',
        row.studentNumber ?? '—',
        row.startDate ?? '—',
        row.endDate ?? '—',
        row.companyName ?? '—',
        row.taxNumber ?? '—',
        row.sgkNumber ?? '—',
        statusLabels[row.record.status] ?? row.record.status,
      ]);
    });

    headers.forEach((header, index) => {
      const longest = Math.max(
        header.length,
        ...projections.map((p) => {
          const vals = [
            p.studentName,
            p.studentNumber,
            p.startDate,
            p.endDate,
            p.companyName,
            p.taxNumber,
            p.sgkNumber,
            statusLabels[p.record.status] ?? p.record.status,
          ];
          return String(vals[index] ?? '').length;
        }),
      );
      sheet.getColumn(index + 1).width = Math.min(40, Math.max(14, longest + 3));
    });

    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }
}
