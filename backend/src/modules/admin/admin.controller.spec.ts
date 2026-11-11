import { describe, expect, it, vi } from 'vitest';
import { AdminController } from './admin.controller';
import { UserRole } from '../../domain/value-objects/role.vo';

describe('AdminController report downloads', () => {
  function createController() {
    const summary = { execute: vi.fn() };
    const report = { execute: vi.fn().mockResolvedValue(Buffer.from('xlsx')) };
    const reports = {
      getHistoricalTerms: vi.fn().mockResolvedValue([]),
      getAdminInternships: vi.fn(),
      getAdminInternshipDetail: vi.fn(),
    };
    const companies = { execute: vi.fn() };
    return {
      controller: new AdminController(summary as never, report as never, reports as never, companies as never),
      summary,
      report,
      reports,
    };
  }

  it('preserves the current-term report filename, headers, and report call order', async () => {
    const { controller, summary, report } = createController();
    summary.execute.mockResolvedValue({ term: { name: 'Güz Dönemi 2026/27' } });
    const response = { set: vi.fn(), end: vi.fn() };

    await controller.currentReport(
      { user: { role: UserRole.ADMIN } } as never,
      undefined,
      response as never,
    );

    expect(report.execute).toHaveBeenCalledWith(UserRole.ADMIN, undefined);
    expect(summary.execute).toHaveBeenCalledWith(UserRole.ADMIN, undefined);
    expect(response.set).toHaveBeenCalledWith({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="KTUN_IMAS_Rapor_TumUniversite_Guz-Donemi-2026-27.xlsx"',
      'Content-Length': '4',
    });
    expect(response.end).toHaveBeenCalledWith(Buffer.from('xlsx'));
  });

  it('preserves historical-term lookup, report arguments, and archive filename', async () => {
    const { controller, report, reports } = createController();
    reports.getHistoricalTerms.mockResolvedValue([{ id: 'term-1', name: 'Güz/26' }]);
    const response = { set: vi.fn(), end: vi.fn() };

    await controller.historicalReport(
      { user: { role: UserRole.ADMIN } } as never,
      'term-1',
      response as never,
    );

    expect(reports.getHistoricalTerms).toHaveBeenCalledOnce();
    expect(report.execute).toHaveBeenCalledWith(UserRole.ADMIN, undefined, 'term-1');
    expect(response.set).toHaveBeenCalledWith({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="KTUN_IMAS_Rapor_Arsiv_Guz-26.xlsx"',
      'Content-Length': '4',
    });
    expect(response.end).toHaveBeenCalledWith(Buffer.from('xlsx'));
  });
});
