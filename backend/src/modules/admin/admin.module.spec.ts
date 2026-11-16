import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { ADMIN_REPORT_WORKBOOK_GENERATOR } from '../../application/ports/admin-report-workbook-generator.port';
import { IReportRepository } from '../../application/ports/report.repository.port';
import { GenerateAdminReportUseCase } from '../../application/use-cases/admin/generate-admin-report.use-case';
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case';
import { AdminReportQueriesUseCase } from '../../application/use-cases/admin/admin-report-queries.use-case';
import { ListAdminCompaniesUseCase } from '../../application/use-cases/company/list-admin-companies.use-case';
import { ExcelJsAdminReportWorkbookGenerator } from '../../infrastructure/services/exceljs-admin-report-workbook-generator';
import { AdminModule } from './admin.module';

describe('AdminModule application wiring', () => {
  it('constructs report queries from the exported report repository port', () => {
    const binding = getProvider(AdminReportQueriesUseCase);

    expect(binding?.inject).toEqual([IReportRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(AdminReportQueriesUseCase);
  });

  function getProvider(token: unknown) {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AdminModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useClass?: unknown;
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    return providers.find((provider) => provider.provide === token);
  }

  it('constructs the dashboard use case from the exported report repository port', () => {
    const binding = getProvider(GetAdminDashboardSummaryUseCase);

    expect(binding?.inject).toEqual([IReportRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(GetAdminDashboardSummaryUseCase);
  });

  it('binds the workbook port to the ExcelJS adapter', () => {
    expect(getProvider(ADMIN_REPORT_WORKBOOK_GENERATOR)?.useClass)
      .toBe(ExcelJsAdminReportWorkbookGenerator);
  });

  it('constructs report generation with the repository and workbook ports', () => {
    const binding = getProvider(GenerateAdminReportUseCase);

    expect(binding?.inject).toEqual([IReportRepository, ADMIN_REPORT_WORKBOOK_GENERATOR]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GenerateAdminReportUseCase);
  });

  it('constructs the company-list use case from the report repository port', () => {
    const binding = getProvider(ListAdminCompaniesUseCase);

    expect(binding?.inject).toEqual([IReportRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListAdminCompaniesUseCase);
  });
});
