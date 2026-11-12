import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { GetInternshipSummaryUseCase } from '../../application/use-cases/report/get-internship-summary.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';
import { ReportModule } from './report.module';

describe('ReportModule application wiring', () => {
  it('constructs the summary use case from the report repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ReportModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetInternshipSummaryUseCase);

    expect(binding?.inject).toEqual([IReportRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(GetInternshipSummaryUseCase);
  });
});
