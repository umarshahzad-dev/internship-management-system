import { describe, expect, it, vi } from 'vitest';
import { IReportRepository } from '../../ports/report.repository.port';
import { AdminReportQueriesUseCase } from './admin-report-queries.use-case';

describe('AdminReportQueriesUseCase', () => {
  function createUseCase() {
    const reports = {
      getHistoricalTerms: vi.fn().mockResolvedValue([]),
      getAdminInternships: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
      getAdminInternshipDetail: vi.fn().mockResolvedValue(null),
    };
    return { useCase: new AdminReportQueriesUseCase(reports as unknown as IReportRepository), reports };
  }

  it('returns historical terms from the report repository', async () => {
    const { useCase, reports } = createUseCase();
    const terms = [{ id: 'term-1', name: 'Güz 2026', totalApplications: 2, archivedAt: '2026-01-01' }];
    reports.getHistoricalTerms.mockResolvedValue(terms);

    await expect(useCase.historicalTerms()).resolves.toBe(terms);
    expect(reports.getHistoricalTerms).toHaveBeenCalledOnce();
  });

  it('passes internship filters through unchanged', async () => {
    const { useCase, reports } = createUseCase();
    const filters = { status: 'COMPLETED', departmentId: 'department-1', termId: 'term-1', term: '2026', page: 2, pageSize: 10 };
    const result = { items: [], total: 0, page: 2, pageSize: 10 };
    reports.getAdminInternships.mockResolvedValue(result);

    await expect(useCase.internships(filters)).resolves.toBe(result);
    expect(reports.getAdminInternships).toHaveBeenCalledWith(filters);
  });

  it('returns the repository detail result, including null', async () => {
    const { useCase, reports } = createUseCase();

    await expect(useCase.internshipDetail('missing')).resolves.toBeNull();
    expect(reports.getAdminInternshipDetail).toHaveBeenCalledWith('missing');
  });
});
