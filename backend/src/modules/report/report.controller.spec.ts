import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { ReportController } from './report.controller';
import { ExportAdminReportUseCase } from '../../application/use-cases/report/export-admin-report.use-case';
import { ExcelJsReportWorkbookGenerator } from '../../infrastructure/services/exceljs-report-workbook-generator';
import { UserRole } from '../../domain/value-objects/role.vo';

describe('ReportController export', () => {
  function createController(data: any) {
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

  it('preserves the CSV-all fallback to a three-sheet XLSX download', async () => {
    const currentDate = new Date().toISOString().slice(0, 10);
    const { controller } = createController({
        internships: [
          {
            studentName: 'Ada Lovelace',
            studentNumber: 'S-1',
            departmentName: 'Mathematics',
            companyName: 'Analytical Engines',
            startDate: '2026-03-01',
            endDate: '2026-03-30',
            status: 'COMPLETED',
            academicGrade: 'A',
          },
        ],
        users: [{ fullName: 'Grace Hopper', email: 'grace@example.test', role: 'STUDENT', departmentName: 'CS', isActive: true }],
        companies: [{ name: 'Compiler Co', taxNumber: 'T1', sgkNumber: 'SGK1', industry: 'Software', city: 'Konya' }],
      });
    const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

    await controller.exportReport(
      { user: { role: UserRole.ADMIN } } as never,
      response as never,
      'all',
      'csv',
    );

    expect(response.setHeader).toHaveBeenNthCalledWith(
      1,
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(response.setHeader).toHaveBeenNthCalledWith(
      2,
      'Content-Disposition',
      `attachment; filename="KTUN_IMAS_Rapor_all_${currentDate}.xlsx"`,
    );
    const buffer = response.end.mock.calls[0][0] as Buffer;
    expect(Buffer.isBuffer(buffer)).toBe(true);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Stajlar', 'Kullanıcılar', 'Firmalar']);
    expect(workbook.getWorksheet('Stajlar')!.getRow(2).values).toEqual([
      undefined,
      'Ada Lovelace',
      'S-1',
      'Mathematics',
      'Analytical Engines',
      '2026-03-01',
      '2026-03-30',
      'COMPLETED',
      'A',
    ]);
    expect(workbook.getWorksheet('Kullanıcılar')!.getRow(2).values).toEqual([
      undefined,
      'Grace Hopper',
      'grace@example.test',
      'STUDENT',
      'CS',
      'Evet',
    ]);
    expect(workbook.getWorksheet('Firmalar')!.getRow(2).values).toEqual([
      undefined,
      'Compiler Co',
      'T1',
      'SGK1',
      'Software',
      'Konya',
    ]);
    expect(response.send).not.toHaveBeenCalled();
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

  it('preserves an empty CSV body for an unsupported report type', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-06T12:00:00.000Z'));
    try {
      const { controller } = createController({ internships: [], users: [], companies: [] });
      const response = { setHeader: vi.fn(), send: vi.fn(), end: vi.fn() };

      await controller.exportReport(
        { user: { role: UserRole.ADMIN } } as never,
        response as never,
        'unsupported',
        'csv',
      );

      expect(response.setHeader).toHaveBeenNthCalledWith(1, 'Content-Type', 'text/csv; charset=utf-8');
      expect(response.setHeader).toHaveBeenNthCalledWith(
        2,
        'Content-Disposition',
        'attachment; filename="rapor_unsupported_2026-05-06.csv"',
      );
      expect(response.send).toHaveBeenCalledWith('');
      expect(response.end).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
