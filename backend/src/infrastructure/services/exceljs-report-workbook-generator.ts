import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { ReportWorkbookGeneratorPort } from '../../application/ports/report-workbook-generator.port';
import type { AdminReportData } from '../../application/ports/report.repository.port';

@Injectable()
export class ExcelJsReportWorkbookGenerator implements ReportWorkbookGeneratorPort {
  async generate(type: string, data: AdminReportData): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const addSheet = (name: string, headers: string[], rows: unknown[][]) => {
      const sheet = workbook.addWorksheet(name);
      sheet.addRow(headers);
      sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B213F' } };
      rows.forEach((row) => sheet.addRow(row));
      headers.forEach((header, index) => {
        const longest = Math.max(header.length, ...rows.map((row) => String(row[index] ?? '').length));
        sheet.getColumn(index + 1).width = Math.min(48, Math.max(14, longest + 2));
      });
      sheet.views = [{ state: 'frozen', ySplit: 1 }];
      if (rows.length > 0) {
        sheet.autoFilter = { from: 'A1', to: `${String.fromCharCode(65 + headers.length - 1)}${rows.length + 1}` };
      }
    };

    if (type === 'all' || type === 'internships') {
      addSheet('Stajlar', ['Öğrenci Adı', 'Öğrenci No', 'Bölüm', 'Firma Adı', 'Başlangıç', 'Bitiş', 'Durum', 'Akademik Not'], data.internships.map((internship) => [internship.studentName, internship.studentNumber, internship.departmentName, internship.companyName, internship.startDate, internship.endDate, internship.status, internship.academicGrade]));
    }
    if (type === 'all' || type === 'users') {
      addSheet('Kullanıcılar', ['Ad Soyad', 'Email', 'Rol', 'Bölüm', 'Aktif mi'], data.users.map((user) => [user.fullName, user.email, user.role, user.departmentName, user.isActive ? 'Evet' : 'Hayır']));
    }
    if (type === 'all' || type === 'companies') {
      addSheet('Firmalar', ['Firma Adı', 'Vergi No', 'SGK No', 'Sektör', 'Şehir'], data.companies.map((company) => [company.name, company.taxNumber, company.sgkNumber, company.industry, company.city]));
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }
}
