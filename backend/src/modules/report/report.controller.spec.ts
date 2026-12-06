import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { ReportController } from './report.controller';
import { ExportAdminReportUseCase } from '../../application/use-cases/report/export-admin-report.use-case';
import { ExcelJsReportWorkbookGenerator } from '../../infrastructure/services/exceljs-report-workbook-generator';
import { UserRole } from '../../domain/value-objects/role.vo';

describe('ReportController export', () => {
  function createController(data: unknown) {
    const reportRepo = { getAdminReportData: vi.fn().mockResolvedValue(data) };
    const reportExportService = new ExportAdminReportUseCase(
      reportRepo as never,
      new ExcelJsReportWorkbookGenerator(),
    );
    const controller = new ReportController({} as never, {} as never, reportExportService);
    return { controller, reportRepo };
  }

  it('preserves filtered CSV rows, quoting, UTF-8 BOM, headers, and send behavior', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-06T12:00:00.000Z'));
    try {
      const { controller, reportRepo } = createController({
        internships: [
          {
            studentName: 'Ada, "A"',
            studentNumber: 'S-1',
            departmentName: 'Computer Science',
            companyName: 'Example Inc',
            startDate: '2026-03-01',
            endDate: '2026-03-30',
            status: 'COMPLETED',
            academicGrade: 'A+',
          },
          {
            studentName: 'Grace Hopper',
            studentNumber: 'S-2',
            departmentName: 'Computer Science',
            companyName: 'Other Inc',
            startDate: '2026-04-01',
            endDate: '2026-04-30',
            status: 'ONGOING',
            academicGrade: 'B',
          },
        ],
        users: [],
        companies: [],
      });
      const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

      await controller.exportReport(
        { user: { role: UserRole.ADMIN } } as never,
        response as never,
        'internships',
        'csv',
        'department-1',
        'term-1',
        'COMPLETED',
      );

      expect(reportRepo.getAdminReportData).toHaveBeenCalledWith('department-1', 'term-1');
      expect(response.setHeader).toHaveBeenNthCalledWith(1, 'Content-Type', 'text/csv; charset=utf-8');
      expect(response.setHeader).toHaveBeenNthCalledWith(
        2,
        'Content-Disposition',
        'attachment; filename="rapor_internships_2026-05-06.csv"',
      );
      expect(response.send).toHaveBeenCalledWith(
        '\uFEFFÖğrenci Adı,Öğrenci No,Bölüm,Firma Adı,Başlangıç,Bitiş,Durum,Akademik Not\n"Ada, ""A""",S-1,Computer Science,Example Inc,2026-03-01,2026-03-30,COMPLETED,A+',
      );
      expect(response.end).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects type=all with format=csv instead of silently returning XLSX', async () => {
    const { controller, reportRepo } = createController({
      internships: [],
      users: [],
      companies: [],
    });
    const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

    await expect(
      controller.exportReport(
        { user: { role: UserRole.ADMIN } } as never,
        response as never,
        'all',
        'csv',
      ),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });

    expect(reportRepo.getAdminReportData).not.toHaveBeenCalled();
    expect(response.send).not.toHaveBeenCalled();
    expect(response.end).not.toHaveBeenCalled();
  });

  it('preserves XLSX sheet selection, report filters, and unfiltered company rows', async () => {
    const { controller, reportRepo } = createController({
      internships: [
        {
          studentName: 'Ada Lovelace', studentNumber: 'S-1', departmentName: 'Math',
          companyName: 'Compiler Co', startDate: '2026-03-01', endDate: '2026-03-30',
          status: 'COMPLETED', academicGrade: 'A',
        },
        {
          studentName: 'Grace Hopper', studentNumber: 'S-2', departmentName: 'CS',
          companyName: 'Other Co', startDate: '2026-04-01', endDate: '2026-04-30',
          status: 'ONGOING', academicGrade: 'B',
        },
      ],
      users: [
        { fullName: 'Ada Lovelace', email: 'ada@example.test', role: 'STUDENT', departmentName: 'Math', isActive: true },
        { fullName: 'Grace Hopper', email: 'grace@example.test', role: 'ACADEMIC', departmentName: 'CS', isActive: true },
      ],
      companies: [
        { name: 'Compiler Co', taxNumber: 'T1', sgkNumber: 'S1', industry: 'Software', city: 'Konya' },
        { name: 'Other Co', taxNumber: 'T2', sgkNumber: 'S2', industry: 'Software', city: 'Ankara' },
      ],
    });
    const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

    await controller.exportReport(
      { user: { role: UserRole.ADMIN } } as never,
      response as never,
      'all',
      'xlsx',
      'department-1',
      'term-1',
      'COMPLETED',
      'STUDENT',
    );

    expect(reportRepo.getAdminReportData).toHaveBeenCalledWith('department-1', 'term-1');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.end.mock.calls[0][0] as Buffer);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Stajlar', 'Kullanıcılar', 'Firmalar']);
    expect(workbook.getWorksheet('Stajlar')!.getRow(2).getCell(1).value).toBe('Ada Lovelace');
    expect(workbook.getWorksheet('Stajlar')!.rowCount).toBe(2);
    expect(workbook.getWorksheet('Kullanıcılar')!.getRow(2).getCell(1).value).toBe('Ada Lovelace');
    expect(workbook.getWorksheet('Kullanıcılar')!.rowCount).toBe(2);
    expect(workbook.getWorksheet('Firmalar')!.rowCount).toBe(3);
    expect(workbook.getWorksheet('Stajlar')!.autoFilter).toBe('A1:H2');
    expect(workbook.getWorksheet('Firmalar')!.autoFilter).toBe('A1:E3');
  });

  it('preserves type-specific XLSX sheet selection and omits filters for empty sheets', async () => {
    const { controller } = createController({ internships: [], users: [], companies: [] });
    const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

    await controller.exportReport(
      { user: { role: UserRole.ADMIN } } as never,
      response as never,
      'internships',
      'xlsx',
    );

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.end.mock.calls[0][0] as Buffer);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Stajlar']);
    expect(workbook.getWorksheet('Stajlar')!.autoFilter).toBeUndefined();
  });

  it.each([
    {
      type: 'users',
      data: {
        internships: [],
        users: [{ fullName: 'Ada, "A"', email: 'ada@example.test', role: 'STUDENT', departmentName: 'CS', isActive: false }],
        companies: [],
      },
      expected:
        '\uFEFFAd Soyad,Email,Rol,Bölüm,Aktif mi\n"Ada, ""A""",ada@example.test,STUDENT,CS,Hayır',
    },
    {
      type: 'companies',
      data: {
        internships: [],
        users: [],
        companies: [{ name: 'Compiler Co', taxNumber: null, sgkNumber: 'SGK1', industry: 'Software', city: 'Konya' }],
      },
      expected: '\uFEFFFirma Adı,Vergi No,SGK No,Sektör,Şehir\nCompiler Co,N/A,SGK1,Software,Konya',
    },
  ])('preserves the $type CSV projection', async ({ type, data, expected }) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-06T12:00:00.000Z'));
    try {
      const { controller } = createController(data);
      const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

      await controller.exportReport(
        { user: { role: UserRole.ADMIN } } as never,
        response as never,
        type,
        'csv',
      );

      expect(response.send).toHaveBeenCalledWith(expected);
      expect(response.end).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects unsupported report types and unsupported export formats explicitly', async () => {
    const { controller, reportRepo } = createController({ internships: [], users: [], companies: [] });
    const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

    await expect(
      controller.exportReport(
        { user: { role: UserRole.ADMIN } } as never,
        response as never,
        'unsupported',
        'csv',
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(
      controller.exportReport(
        { user: { role: UserRole.ADMIN } } as never,
        response as never,
        'internships',
        'pdf',
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(reportRepo.getAdminReportData).not.toHaveBeenCalled();
    expect(response.send).not.toHaveBeenCalled();
    expect(response.end).not.toHaveBeenCalled();
  });

  it('escapes formula injection payloads in exported CSV responses', async () => {
    const { controller } = createController({
      internships: [{
        studentName: '=CMD()',
        studentNumber: '+2+2',
        departmentName: 'CS',
        companyName: '-cmd',
        startDate: '2026-03-01',
        endDate: '2026-03-30',
        status: 'COMPLETED',
        academicGrade: '@SUM(A1)',
      }],
      users: [],
      companies: [],
    });
    const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

    await controller.exportReport(
      { user: { role: UserRole.ADMIN } } as never,
      response as never,
      'internships',
      'csv',
    );

    expect(response.send).toHaveBeenCalledWith(
      '\uFEFFÖğrenci Adı,Öğrenci No,Bölüm,Firma Adı,Başlangıç,Bitiş,Durum,Akademik Not\n\'=CMD(),\'+2+2,CS,\'-cmd,2026-03-01,2026-03-30,COMPLETED,\'@SUM(A1)',
    );
  });
});
