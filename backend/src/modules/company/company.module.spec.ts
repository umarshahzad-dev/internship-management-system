import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { ListCompaniesUseCase } from '../../application/use-cases/company/list-companies.use-case';
import { CompanyModule } from './company.module';

describe('CompanyModule application wiring', () => {
  it('constructs the company list query from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, CompanyModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListCompaniesUseCase);

    expect(binding?.inject).toEqual([ICompanyRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListCompaniesUseCase);
  });
});
