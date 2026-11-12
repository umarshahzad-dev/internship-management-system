import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { GetInternshipHistoryUseCase } from '../../application/use-cases/internship/get-internship-history.use-case';
import { InternshipModule } from './internship.module';

describe('InternshipModule application wiring', () => {
  it('constructs internship history queries from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (history: unknown, internships: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetInternshipHistoryUseCase);

    expect(binding?.inject).toEqual([IInternshipStatusHistoryRepository, IInternshipRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GetInternshipHistoryUseCase);
  });
});
