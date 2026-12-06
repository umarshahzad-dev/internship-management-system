import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import type { AdminReportData } from '../../application/ports/report.repository.port';
import { ExcelJsAdminReportWorkbookGenerator } from './exceljs-admin-report-workbook-generator';

describe('ExcelJsAdminReportWorkbookGenerator', () => {
  it('preserves workbook sheets, values, and header formatting', async () => {
    const data: AdminReportData = {
      internships: [{
        studentName: 'Ada Lovelace',
        studentNumber: 'S-1',
        departmentName: 'Mathematics',
        companyName: 'Analytical Engines',
        startDate: '2026-03-01',
        endDate: '2026-03-30',
        status: 'COMPLETED',
        academicGrade: 'A',
      }],
      users: [{ fullName: 'Grace Hopper', email: 'grace@example.test', role: 'STUDENT', departmentName: 'CS', isActive: true }],
      companies: [{ name: 'Compiler Co', taxNumber: 'T1', sgkNumber: 'SGK1', industry: 'Software', city: 'Konya' }],
    };

    const buffer = await new ExcelJsAdminReportWorkbookGenerator().generate(data);

    expect(Buffer.isBuffer(buffer)).toBe(true);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Stajlar', 'Kullanıcılar', 'Firmalar']);
    expect(workbook.getWorksheet('Stajlar')!.getRow(2).values).toEqual([
      undefined, 'Ada Lovelace', 'S-1', 'Mathematics', 'Analytical Engines',
      '2026-03-01', '2026-03-30', 'COMPLETED', 'A',
    ]);
    expect(workbook.getWorksheet('Kullanıcılar')!.getRow(2).values).toEqual([
      undefined, 'Grace Hopper', 'grace@example.test', 'STUDENT', 'CS', 'Evet',
    ]);
    expect(workbook.getWorksheet('Firmalar')!.getRow(2).values).toEqual([
      undefined, 'Compiler Co', 'T1', 'SGK1', 'Software', 'Konya',
    ]);
    expect(workbook.getWorksheet('Stajlar')!.getRow(1).font.bold).toBe(true);
    expect(workbook.getWorksheet('Stajlar')!.getRow(1).fill).toMatchObject({
      fgColor: { argb: 'FF0B213F' },
    });
  });

  it('preserves worksheet auto-filters when report data is empty', async () => {
    const buffer = await new ExcelJsAdminReportWorkbookGenerator().generate({
      internships: [],
      users: [],
      companies: [],
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    expect(workbook.getWorksheet('Stajlar')!.autoFilter).toBe('A1:H1');
    expect(workbook.getWorksheet('Kullanıcılar')!.autoFilter).toBe('A1:E1');
    expect(workbook.getWorksheet('Firmalar')!.autoFilter).toBe('A1:E1');
  });
});
