import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IAcademicCalendarRepository } from '../../application/ports/academic-calendar.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { GetNextTermUseCase } from '../../application/use-cases/calendar/get-next-term.use-case';
import { AcademicCalendarModule } from './academic-calendar.module';

describe('AcademicCalendarModule application wiring', () => {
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
});
