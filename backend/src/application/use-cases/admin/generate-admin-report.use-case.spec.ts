import { describe, expect, it, vi } from 'vitest';
import type { AdminReportData } from '../../ports/report.repository.port';
import { GenerateAdminReportUseCase } from './generate-admin-report.use-case';

describe('GenerateAdminReportUseCase', () => {
  it('passes scoped report data to the workbook generator and returns its file', async () => {
    const data: AdminReportData = {
      internships: [],
      users: [],
      companies: [],
    };
    const buffer = Buffer.from('workbook');
    const reports = { getAdminReportData: vi.fn().mockResolvedValue(data) };
    const workbookGenerator = { generate: vi.fn().mockResolvedValue(buffer) };
    const useCase = new GenerateAdminReportUseCase(reports as never, workbookGenerator);

    await expect(useCase.execute('ADMIN', 'department-1', 'term-1')).resolves.toBe(buffer);
    expect(reports.getAdminReportData).toHaveBeenCalledWith('department-1', 'term-1');
    expect(workbookGenerator.generate).toHaveBeenCalledWith(data);
  });

  it('preserves the admin-only gate before reading or generating a report', async () => {
    const reports = { getAdminReportData: vi.fn() };
    const workbookGenerator = { generate: vi.fn() };
    const useCase = new GenerateAdminReportUseCase(reports as never, workbookGenerator);

    await expect(useCase.execute('ACADEMIC')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      statusCode: 403,
      message: 'Only administrators can generate reports',
    });
    expect(reports.getAdminReportData).not.toHaveBeenCalled();
    expect(workbookGenerator.generate).not.toHaveBeenCalled();
  });
});
