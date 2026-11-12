import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';
import { AdminModule } from './admin.module';

describe('AdminModule application wiring', () => {
  it('constructs the dashboard use case from the exported report repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AdminModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetAdminDashboardSummaryUseCase);

    expect(binding?.inject).toEqual([IReportRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(GetAdminDashboardSummaryUseCase);
  });
});
