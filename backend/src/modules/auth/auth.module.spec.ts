import { MODULE_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { IDepartmentNameReader } from '../../application/ports/department-name-reader.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { GetMeUseCase } from '../../application/use-cases/auth/get-me.use-case';
import { AuthModule } from './auth.module';

describe('AuthModule application wiring', () => {
  it('resolves GetMe from its existing repository and department-name ports', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AuthModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (users: unknown, departments: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetMeUseCase);
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: IUserRepository, useValue: {} },
        { provide: IDepartmentNameReader, useValue: {} },
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual([IUserRepository, IDepartmentNameReader]);
    expect(testingModule.get(GetMeUseCase)).toBeInstanceOf(GetMeUseCase);

    await testingModule.close();
  });
});
