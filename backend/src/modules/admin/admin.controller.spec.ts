import { describe, expect, it, vi } from 'vitest';
import { AdminReportController } from './admin-report.controller';
import { AdminController } from './admin.controller';
import { UserRole } from '../../domain/value-objects/role.vo';

describe('AdminReportController downloads', () => {
  function createController() {
    const summary = { execute: vi.fn() };
    const report = { execute: vi.fn().mockResolvedValue(Buffer.from('xlsx')) };
    const reportQueries = {
      historicalTerms: vi.fn().mockResolvedValue([]),
      internships: vi.fn(),
      internshipDetail: vi.fn(),
    };
    const companies = { execute: vi.fn() };
    return {
      controller: new AdminReportController(summary as never, report as never, reportQueries as never),
      summary,
      report,
      reportQueries,
    };
  }

  it('preserves historical-term listing delegation', async () => {
    const { controller, reportQueries } = createController();

    await expect(controller.historicalTerms()).resolves.toEqual([]);

    expect(reportQueries.historicalTerms).toHaveBeenCalledOnce();
  });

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
    const { controller, report, reportQueries } = createController();
    reportQueries.historicalTerms.mockResolvedValue([{ id: 'term-1', name: 'Güz/26' }]);
    const response = { set: vi.fn(), end: vi.fn() };

    await controller.historicalReport(
      { user: { role: UserRole.ADMIN } } as never,
      'term-1',
      response as never,
    );

    expect(reportQueries.historicalTerms).toHaveBeenCalledOnce();
    expect(report.execute).toHaveBeenCalledWith(UserRole.ADMIN, undefined, 'term-1');
    expect(response.set).toHaveBeenCalledWith({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="KTUN_IMAS_Rapor_Arsiv_Guz-26.xlsx"',
      'Content-Length': '4',
    });
    expect(response.end).toHaveBeenCalledWith(Buffer.from('xlsx'));
  });
});

describe('AdminController internship queries', () => {
  function createController() {
    const summary = { execute: vi.fn() };
    const reportQueries = {
      historicalTerms: vi.fn().mockResolvedValue([]),
      internships: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
      internshipDetail: vi.fn().mockResolvedValue(null),
    };
    const companies = { execute: vi.fn() };
    return {
      controller: new AdminController(summary as never, reportQueries as never, companies as never),
      reportQueries,
    };
  }

  it('preserves admin internship filters and pagination defaults', async () => {
    const { controller, reportQueries } = createController();

    await controller.adminInternships('PENDING', 'department-1', 'term-1', '2026', '0', 'bad');

    expect(reportQueries.internships).toHaveBeenCalledWith({
      status: 'PENDING',
      departmentId: 'department-1',
      termId: 'term-1',
      term: '2026',
      page: 1,
      pageSize: 20,
    });
  });

  it('preserves internship detail projection and not-found behavior', async () => {
    const { controller, reportQueries } = createController();
    const item = { id: 'internship-1', readOnly: true };
    reportQueries.internshipDetail.mockResolvedValue(item);

    await expect(controller.adminInternshipDetail('internship-1')).resolves.toBe(item);
    expect(reportQueries.internshipDetail).toHaveBeenCalledWith('internship-1');

    reportQueries.internshipDetail.mockResolvedValue(null);
    await expect(controller.adminInternshipDetail('missing')).rejects.toMatchObject({
      status: 404,
      message: 'Internship not found',
    });
  });

});
