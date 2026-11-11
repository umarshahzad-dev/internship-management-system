import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';

import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicArchiveExcelService {
  constructor(private readonly academicRepository: IAcademicRepository) {}

  async exportArchiveExcel(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ buffer: Buffer; filename: string }> {
    const result = await this.academicRepository.findArchive(departmentId, {
      ...params,
      page: 1,
      limit: 10000,
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Staj Arşivi');

    sheet.columns = [
      { header: 'Öğrenci No', key: 'studentNumber', width: 16 },
      { header: 'Öğrenci Adı Soyadı', key: 'studentName', width: 25 },
      { header: 'Firma Adı', key: 'companyName', width: 30 },
      { header: 'Başlangıç Tarihi', key: 'startDate', width: 16 },
      { header: 'Bitiş Tarihi', key: 'endDate', width: 16 },
      { header: 'Değerlendirme Sonucu', key: 'result', width: 22 },
      { header: 'Kesinleştirme Tarihi', key: 'finalizedAt', width: 22 },
      { header: 'Komisyon Notu', key: 'academicNote', width: 35 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    for (const item of result.items) {
      sheet.addRow({
        studentNumber: item.studentNumber || '—',
        studentName: item.studentName,
        companyName: item.companyName,
        startDate: item.startDate,
        endDate: item.endDate,
        result: item.result === 'PASS' ? 'BAŞARILI (GEÇTİ)' : 'BAŞARISIZ (KALDI)',
        finalizedAt: item.finalizedAt ? item.finalizedAt.slice(0, 10) : '—',
        academicNote: item.academicNote || '—',
      });
    }

    const uint8Array = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(uint8Array);
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      buffer,
      filename: `staj-arsivi-${dateStr}.xlsx`,
    };
  }
}
