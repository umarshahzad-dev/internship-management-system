import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { ListDailyLogsUseCase } from '../../application/use-cases/daily-log/list-daily-logs.use-case';
import { DailyLogModule } from './daily-log.module';

describe('DailyLogModule application wiring', () => {
  it('constructs the daily log query from its existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (dailyLogRepository: unknown, internshipRepository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListDailyLogsUseCase);

    expect(binding?.inject).toEqual([IDailyLogRepository, IInternshipRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(ListDailyLogsUseCase);
  });
});
