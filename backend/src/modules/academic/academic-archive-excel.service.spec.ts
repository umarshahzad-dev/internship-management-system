import { describe, expect, it, vi } from 'vitest';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import type { IAcademicArchiveWorkbookGenerator } from '../../application/ports/academic-archive-workbook-generator.port';
import type {
  AcademicArchiveListItem,
  IAcademicRepository,
} from '../../application/ports/academic.repository.port';

describe('AcademicArchiveExcelService (F13-006)', () => {
  it('exports more than 100 rows via findArchiveForExport without UI pagination clamping', async () => {
    const rows: AcademicArchiveListItem[] = Array.from({ length: 150 }, (_, index) => ({
      id: `intern-${index + 1}`,
      studentNumber: `2026${String(index + 1).padStart(4, '0')}`,
      studentName: `Student ${index + 1}`,
      companyName: `Company ${index + 1}`,
      startDate: '2026-06-01',
      endDate: '2026-07-01',
      status: 'COMPLETED',
      result: 'PASS',
      finalizedAt: '2026-07-15T10:00:00.000Z',
      academicNote: null,
    }));

    const academicRepository = {
      findArchive: vi.fn(),
      findArchiveForExport: vi.fn().mockResolvedValue(rows),
    } as unknown as IAcademicRepository;
    const workbookGenerator = {
      generate: vi.fn().mockResolvedValue(Buffer.from('xlsx-bytes')),
    } as unknown as IAcademicArchiveWorkbookGenerator;

    const service = new AcademicArchiveExcelService(
      academicRepository,
      workbookGenerator,
    );

    const result = await service.exportArchiveExcel('dept-1', { result: 'PASS' });

    expect(academicRepository.findArchive).not.toHaveBeenCalled();
    expect(academicRepository.findArchiveForExport).toHaveBeenCalledWith('dept-1', {
      result: 'PASS',
      maxRows: 10000,
    });
    expect(workbookGenerator.generate).toHaveBeenCalledWith(rows);
    expect((workbookGenerator.generate as ReturnType<typeof vi.fn>).mock.calls[0][0]).toHaveLength(150);
    expect(result.buffer).toEqual(Buffer.from('xlsx-bytes'));
    expect(result.filename).toMatch(/^staj-arsivi-\d{8}\.xlsx$/);
  });
});
