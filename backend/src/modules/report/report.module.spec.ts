import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { GenerateInternshipCsvUseCase } from '../../application/use-cases/report/generate-internship-csv.use-case';
import { GetInternshipSummaryUseCase } from '../../application/use-cases/report/get-internship-summary.use-case';
import { ExportAdminReportUseCase } from '../../application/use-cases/report/export-admin-report.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';
import { REPORT_WORKBOOK_GENERATOR } from '../../application/ports/report-workbook-generator.port';
import { ExcelJsReportWorkbookGenerator } from '../../infrastructure/services/exceljs-report-workbook-generator';
import { ReportModule } from './report.module';

describe('ReportModule application wiring', () => {
  function getProvider(token: unknown) {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ReportModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useClass?: unknown;
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    return providers.find((provider) => provider.provide === token);
  }

  it.each([
    ['summary', GetInternshipSummaryUseCase],
    ['CSV generation', GenerateInternshipCsvUseCase],
  ])('constructs the %s use case from the report repository port', (_name, useCase) => {
    const binding = getProvider(useCase);

    expect(binding?.inject).toEqual([IReportRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(useCase);
  });

  it('binds the workbook port to the ExcelJS adapter', () => {
    expect(getProvider(REPORT_WORKBOOK_GENERATOR)?.useClass)
      .toBe(ExcelJsReportWorkbookGenerator);
  });

  it('constructs report export from the repository and workbook ports', () => {
    const binding = getProvider(ExportAdminReportUseCase);

    expect(binding?.inject).toEqual([IReportRepository, REPORT_WORKBOOK_GENERATOR]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(ExportAdminReportUseCase);
  });
});
