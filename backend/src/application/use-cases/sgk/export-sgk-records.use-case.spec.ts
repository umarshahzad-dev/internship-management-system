import ExcelJS from 'exceljs';
import { describe, expect, it, vi } from 'vitest';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { ExcelJsSgkRecordsWorkbookExporter } from '../../../infrastructure/services/exceljs-sgk-records-workbook-exporter.service';
import { ExportSgkRecordsUseCase } from './export-sgk-records.use-case';

const tracking = (id: string, status: SgkStatus) => new SgkTracking(
  id, `internship-${id}`, status, null,
  new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-02T00:00:00.000Z'),
);

describe('ExportSgkRecordsUseCase workbook contract', () => {
  it('preserves workbook name, headers, styling, values, fallbacks, widths, and frozen heading', async () => {
    const repository = {
      findAllByDepartmentWithProjection: vi.fn().mockResolvedValue([
        {
          record: tracking('1', SgkStatus.PENDING),
          studentName: 'Ada Student', studentNumber: '12345', tcKimlik: 'masked',
          companyName: 'Example Ltd', taxNumber: 'tax-1', sgkNumber: 'sgk-1',
          city: 'Konya', startDate: '2026-06-01', endDate: '2026-06-30',
          internshipStatus: 'APPROVED_PENDING_SGK',
        },
        {
          record: tracking('2', SgkStatus.ACTIVE),
          studentName: null, studentNumber: null, tcKimlik: null,
          companyName: null, taxNumber: null, sgkNumber: null,
          startDate: null, endDate: null,
          internshipStatus: 'ONGOING',
        },
      ]),
    };

    const exporter = new ExcelJsSgkRecordsWorkbookExporter();
    const buffer = await new ExportSgkRecordsUseCase(repository as never, exporter).execute('department-1');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('SGK Kuyruğu');

    expect(repository.findAllByDepartmentWithProjection).toHaveBeenCalledWith('department-1');
    expect(buffer).toBeInstanceOf(Buffer);
    expect(sheet).toBeDefined();
    expect(sheet!.getRow(1).values).toEqual([
      undefined,
      'Öğrenci Adı',
      'Öğrenci Numarası',
      'T.C. Kimlik No',
      'Firma',
      'Vergi No',
      'SGK No',
      'Staj Başlangıç',
      'Staj Bitiş',
      'Durum',
    ]);
    expect(sheet!.getRow(1).font.bold).toBe(true);
    expect(sheet!.getRow(1).font.color?.argb).toBe('FFFFFFFF');
    expect(sheet!.getRow(1).fill).toMatchObject({
      type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B213F' },
    });
    expect(sheet!.getRow(2).values).toEqual([
      undefined, 'Ada Student', '12345', 'masked', 'Example Ltd', 'tax-1', 'sgk-1',
      '2026-06-01', '2026-06-30', 'Bekliyor',
    ]);
    expect(sheet!.getRow(3).values).toEqual([
      undefined, '—', '—', '—', '—', '—', '—', '—', '—', 'Aktif',
    ]);
    expect(sheet!.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(sheet!.getColumn(1).width).toBeGreaterThanOrEqual(14);
    expect(sheet!.getColumn(1).width).toBeLessThanOrEqual(40);
    expect(sheet!.getColumn(1).width).toBe(14);
  });

  it('preserves the empty export as a header-only sheet with minimum widths', async () => {
    const repository = { findAllByDepartmentWithProjection: vi.fn().mockResolvedValue([]) };
    const exporter = new ExcelJsSgkRecordsWorkbookExporter();
    const buffer = await new ExportSgkRecordsUseCase(repository as never, exporter).execute('department-1');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('SGK Kuyruğu')!;

    expect(sheet.rowCount).toBe(1);
    expect(sheet.getColumn(1).width).toBe(14);
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
  });
});
