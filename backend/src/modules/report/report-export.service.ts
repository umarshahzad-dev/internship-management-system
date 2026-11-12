import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';

import { IReportRepository } from '../../application/ports/report.repository.port';
import { renderReportCsv } from './report-csv-renderer';

export type ReportExportFile =
  | {
      format: 'csv';
      contentType: 'text/csv; charset=utf-8';
      filename: string;
      content: string;
    }
  | {
      format: 'xlsx';
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      filename: string;
      content: Buffer;
    };

@Injectable()
export class ReportExportService {
  constructor(private readonly reportRepository: IReportRepository) {}

  async execute(options: {
    type: string;
    format: string;
    departmentId?: string;
    termId?: string;
    status?: string;
    userRole?: string;
  }): Promise<ReportExportFile> {
    const { type, format, departmentId, termId, status, userRole } = options;
    const data = await this.reportRepository.getAdminReportData(departmentId, termId);
    let filteredInternships = data.internships;
    if (status) {
      filteredInternships = filteredInternships.filter((internship) => internship.status === status);
    }
    let filteredUsers = data.users;
    if (userRole) {
      filteredUsers = filteredUsers.filter((user) => user.role === userRole);
    }

    const timestamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv' && type !== 'all') {
      return {
        format: 'csv',
        contentType: 'text/csv; charset=utf-8',
        filename: `rapor_${type}_${timestamp}.csv`,
        content: renderReportCsv(type, {
          ...data,
          internships: filteredInternships,
          users: filteredUsers,
        }),
      };
    }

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
      addSheet('Stajlar', ['Öğrenci Adı', 'Öğrenci No', 'Bölüm', 'Firma Adı', 'Başlangıç', 'Bitiş', 'Durum', 'Akademik Not'], filteredInternships.map((internship) => [internship.studentName, internship.studentNumber, internship.departmentName, internship.companyName, internship.startDate, internship.endDate, internship.status, internship.academicGrade]));
    }
    if (type === 'all' || type === 'users') {
      addSheet('Kullanıcılar', ['Ad Soyad', 'Email', 'Rol', 'Bölüm', 'Aktif mi'], filteredUsers.map((user) => [user.fullName, user.email, user.role, user.departmentName, user.isActive ? 'Evet' : 'Hayır']));
    }
    if (type === 'all' || type === 'companies') {
      addSheet('Firmalar', ['Firma Adı', 'Vergi No', 'SGK No', 'Sektör', 'Şehir'], data.companies.map((company) => [company.name, company.taxNumber, company.sgkNumber, company.industry, company.city]));
    }

    return {
      format: 'xlsx',
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `KTUN_IMAS_Rapor_${type}_${timestamp}.xlsx`,
      content: Buffer.from(await workbook.xlsx.writeBuffer()),
    };
  }
}
