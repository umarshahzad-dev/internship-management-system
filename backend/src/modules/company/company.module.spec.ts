import { MODULE_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { ICompanyImportCsvParser } from '../../application/ports/company-import-csv-parser.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { ListCompaniesUseCase } from '../../application/use-cases/company/list-companies.use-case';
import { DeactivateCompanyUseCase } from '../../application/use-cases/company/deactivate-company.use-case';
import { VerifyCompanyUseCase } from '../../application/use-cases/company/verify-company.use-case';
import { CreateCompanyUseCase } from '../../application/use-cases/company/create-company.use-case';
import { UpdateCompanyUseCase } from '../../application/use-cases/company/update-company.use-case';
import { ImportCompaniesUseCase } from '../../application/use-cases/company/import-companies.use-case';
import { CompanyModule } from './company.module';

describe('CompanyModule application wiring', () => {
  it('constructs the company update use case from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, CompanyModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dates: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateCompanyUseCase);

    expect(binding?.inject).toEqual([ICompanyRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(UpdateCompanyUseCase);
  });

  it('constructs the company creation use case from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, CompanyModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dates: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateCompanyUseCase);

    expect(binding?.inject).toEqual([ICompanyRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(CreateCompanyUseCase);
  });

  it.each([DeactivateCompanyUseCase, VerifyCompanyUseCase])('constructs %s from existing ports', (useCase) => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, CompanyModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === useCase);

    expect(binding?.inject).toEqual([ICompanyRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(useCase);
  });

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

  it('resolves the import use-case factory through the Nest dependency injector', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, CompanyModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ImportCompaniesUseCase);
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: ICompanyRepository, useValue: {} },
        { provide: IDateProvider, useValue: {} },
        { provide: ICompanyImportCsvParser, useValue: {} },
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual([
      ICompanyRepository,
      IDateProvider,
      ICompanyImportCsvParser,
    ]);
    expect(testingModule.get(ImportCompaniesUseCase)).toBeInstanceOf(ImportCompaniesUseCase);

    await testingModule.close();
  });
});
