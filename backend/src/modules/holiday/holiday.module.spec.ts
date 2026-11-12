import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IHolidayRepository } from '../../application/ports/holiday.repository.port';
import { CalculateWorkingDaysUseCase } from '../../application/use-cases/holiday/calculate-working-days.use-case';
import { HolidayModule } from './holiday.module';

describe('HolidayModule application wiring', () => {
  it('constructs the working-day calculation from the existing holiday repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HolidayModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CalculateWorkingDaysUseCase);

    expect(binding?.inject).toEqual([IHolidayRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(CalculateWorkingDaysUseCase);
  });
});
