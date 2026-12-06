import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IAcademicCalendarRepository } from '../../application/ports/academic-calendar.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { CreateCalendarUseCase } from '../../application/use-cases/calendar/create-calendar.use-case';
import { DeleteCalendarUseCase } from '../../application/use-cases/calendar/delete-calendar.use-case';
import { GetNextTermUseCase } from '../../application/use-cases/calendar/get-next-term.use-case';
import { ListCalendarsUseCase } from '../../application/use-cases/calendar/list-calendars.use-case';
import { UpdateCalendarUseCase } from '../../application/use-cases/calendar/update-calendar.use-case';
import { AcademicCalendarModule } from './academic-calendar.module';

describe('AcademicCalendarModule application wiring', () => {
  it('constructs DeleteCalendarUseCase from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AcademicCalendarModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DeleteCalendarUseCase);

    expect(binding?.inject).toEqual([IAcademicCalendarRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(DeleteCalendarUseCase);
  });

  it('constructs UpdateCalendarUseCase from the existing repository and date ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AcademicCalendarModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateCalendarUseCase);

    expect(binding?.inject).toEqual([IAcademicCalendarRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(UpdateCalendarUseCase);
  });

  it('constructs CreateCalendarUseCase from the existing repository and date ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AcademicCalendarModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateCalendarUseCase);

    expect(binding?.inject).toEqual([IAcademicCalendarRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(CreateCalendarUseCase);
  });

  it('constructs GetNextTermUseCase from the existing repository and date ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AcademicCalendarModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetNextTermUseCase);

    expect(binding?.inject).toEqual([IAcademicCalendarRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GetNextTermUseCase);
  });

  it('constructs ListCalendarsUseCase from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AcademicCalendarModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListCalendarsUseCase);

    expect(binding?.inject).toEqual([IAcademicCalendarRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListCalendarsUseCase);
  });
});
