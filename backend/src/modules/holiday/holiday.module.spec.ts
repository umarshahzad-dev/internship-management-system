import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IHolidayRepository } from '../../application/ports/holiday.repository.port';
import { CalculateWorkingDaysUseCase } from '../../application/use-cases/holiday/calculate-working-days.use-case';
import { ListHolidaysUseCase } from '../../application/use-cases/holiday/list-holidays.use-case';
import { CreateHolidayUseCase } from '../../application/use-cases/holiday/create-holiday.use-case';
import { UpdateHolidayUseCase } from '../../application/use-cases/holiday/update-holiday.use-case';
import { DeleteHolidayUseCase } from '../../application/use-cases/holiday/delete-holiday.use-case';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { HolidayModule } from './holiday.module';

describe('HolidayModule application wiring', () => {
  it('constructs holiday creation from its existing repository and date ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HolidayModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dates: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateHolidayUseCase);

    expect(binding?.inject).toEqual([IHolidayRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(CreateHolidayUseCase);
  });

  it('constructs the holiday list query from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HolidayModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListHolidaysUseCase);

    expect(binding?.inject).toEqual([IHolidayRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListHolidaysUseCase);
  });

  it('constructs holiday updates from their existing repository and date ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HolidayModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dates: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateHolidayUseCase);

    expect(binding?.inject).toEqual([IHolidayRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(UpdateHolidayUseCase);
  });

  it('constructs holiday deletion from its existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HolidayModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DeleteHolidayUseCase);

    expect(binding?.inject).toEqual([IHolidayRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(DeleteHolidayUseCase);
  });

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
