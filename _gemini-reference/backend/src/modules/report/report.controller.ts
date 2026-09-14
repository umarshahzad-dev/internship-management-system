import { Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import ExcelJS from 'exceljs';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { GenerateInternshipCsvUseCase } from '../../application/use-cases/report/generate-internship-csv.use-case';
import { GetInternshipSummaryUseCase } from '../../application/use-cases/report/get-internship-summary.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';

@Controller('reports')
@UseGuards(AuthGuard, RolesGuard)
export class ReportController {
  constructor(
    private readonly generateCsvUseCase: GenerateInternshipCsvUseCase,
    private readonly getSummaryUseCase: GetInternshipSummaryUseCase,
    private readonly reportRepo: IReportRepository,
  ) {}

  @Get('summary')
  @Roles(UserRole.ADMIN)
  async summary(@Req() req: AuthenticatedRequest) {
    return this.getSummaryUseCase.execute(req.user!.role);
  }

  @Get('internships/csv')
  @Roles(UserRole.ADMIN)
  async downloadInternshipCsv(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    const csvString = await this.generateCsvUseCase.execute(req.user!.role, {
      status,
      departmentId,
    });
    const timestamp = new Date().toISOString().slice(0, 10);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="staj_raporu_${timestamp}.csv"`,
    );
    res.send(csvString);
  }

  @Get('export')
  @Roles(UserRole.ADMIN)
  async exportReport(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
    @Query('type') type = 'all',
    @Query('format') format = 'xlsx',
    @Query('departmentId') departmentId?: string,
    @Query('termId') termId?: string,
    @Query('status') status?: string,
    @Query('role') userRole?: string,
  ) {
    const data = await this.reportRepo.getAdminReportData(departmentId, termId);
    let filteredInternships = data.internships;
    if (status) {
      filteredInternships = filteredInternships.filter((i) => i.status === status);
    }
    let filteredUsers = data.users;
    if (userRole) {
      filteredUsers = filteredUsers.filter((u) => u.role === userRole);
    }

    const timestamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv' && type !== 'all') {
      const escape = (val: string | null | undefined) => {
        const str = String(val ?? 'N/A');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
      };

      let csvContent = '';
      if (type === 'internships') {
        const headers = ['Öğrenci Adı', 'Öğrenci No', 'Bölüm', 'Firma Adı', 'Başlangıç', 'Bitiş', 'Durum', 'Akademik Not'];
        const rows = [headers.join(',')];
        for (const i of filteredInternships) {
          rows.push([escape(i.studentName), escape(i.studentNumber), escape(i.departmentName), escape(i.companyName), escape(i.startDate), escape(i.endDate), escape(i.status), escape(i.academicGrade)].join(','));
        }
        csvContent = '\uFEFF' + rows.join('\n');
      } else if (type === 'users') {
        const headers = ['Ad Soyad', 'Email', 'Rol', 'Bölüm', 'Aktif mi'];
        const rows = [headers.join(',')];
        for (const u of filteredUsers) {
          rows.push([escape(u.fullName), escape(u.email), escape(u.role), escape(u.departmentName), u.isActive ? 'Evet' : 'Hayır'].join(','));
        }
        csvContent = '\uFEFF' + rows.join('\n');
      } else if (type === 'companies') {
        const headers = ['Firma Adı', 'Vergi No', 'SGK No', 'Sektör', 'Şehir'];
        const rows = [headers.join(',')];
        for (const c of data.companies) {
          rows.push([escape(c.name), escape(c.taxNumber), escape(c.sgkNumber), escape(c.industry), escape(c.city)].join(','));
        }
        csvContent = '\uFEFF' + rows.join('\n');
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="rapor_${type}_${timestamp}.csv"`);
      return res.send(csvContent);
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
      addSheet('Stajlar', ['Öğrenci Adı', 'Öğrenci No', 'Bölüm', 'Firma Adı', 'Başlangıç', 'Bitiş', 'Durum', 'Akademik Not'], filteredInternships.map(i => [i.studentName, i.studentNumber, i.departmentName, i.companyName, i.startDate, i.endDate, i.status, i.academicGrade]));
    }
    if (type === 'all' || type === 'users') {
      addSheet('Kullanıcılar', ['Ad Soyad', 'Email', 'Rol', 'Bölüm', 'Aktif mi'], filteredUsers.map(u => [u.fullName, u.email, u.role, u.departmentName, u.isActive ? 'Evet' : 'Hayır']));
    }
    if (type === 'all' || type === 'companies') {
      addSheet('Firmalar', ['Firma Adı', 'Vergi No', 'SGK No', 'Sektör', 'Şehir'], data.companies.map(c => [c.name, c.taxNumber, c.sgkNumber, c.industry, c.city]));
    }

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="KTUN_IMAS_Rapor_${type}_${timestamp}.xlsx"`);
    return res.end(buffer);
  }
}
