import { Module, type Type } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import type { Provider } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { UpdateUserUseCase } from '../../application/use-cases/user/update-user.use-case';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';
import { DepartmentRepository } from '../../infrastructure/repositories/department.repository';
import { DepartmentModule } from '../department/department.module';
import { UserModule } from './user.module';

describe('UserModule department repository wiring', () => {
  function getBinding(moduleType: Type<unknown>, token: unknown): Provider {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, moduleType) as Provider[];
    const binding = providers.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === token,
    );

    if (!binding) {
      throw new Error(`Provider binding not found for ${String(token)}`);
    }

    return binding;
  }

  it('keeps module-local adapters separate and injects the UserModule adapter into its use case', async () => {
    const departmentFindOne = vi.fn().mockResolvedValue(null);
    const userFindOne = vi.fn().mockResolvedValue(null);
    class DepartmentProviderScope {}
    class UserProviderScope {}
    class CombinedProviderScope {}

    Module({
      providers: [
        getBinding(DepartmentModule, IDepartmentRepository),
        {
          provide: getRepositoryToken(DepartmentEntity),
          useValue: { findOne: departmentFindOne },
        },
      ],
      exports: [IDepartmentRepository],
    })(DepartmentProviderScope);

    Module({
      providers: [
        getBinding(UserModule, IDepartmentRepository),
        getBinding(UserModule, UpdateUserUseCase),
        { provide: IUserRepository, useValue: {} },
        { provide: IDateProvider, useValue: {} },
        {
          provide: getRepositoryToken(DepartmentEntity),
          useValue: { findOne: userFindOne },
        },
      ],
      exports: [IDepartmentRepository, UpdateUserUseCase],
    })(UserProviderScope);

    Module({ imports: [DepartmentProviderScope, UserProviderScope] })(CombinedProviderScope);

    const testingModule = await Test.createTestingModule({
      imports: [CombinedProviderScope],
    }).compile();

    const departmentModuleRepository = testingModule
      .select(DepartmentProviderScope)
      .get(IDepartmentRepository, { strict: true });
    const userModuleRepository = testingModule
      .select(UserProviderScope)
      .get(IDepartmentRepository, { strict: true });
    const updateUserUseCase = testingModule
      .select(UserProviderScope)
      .get(UpdateUserUseCase, { strict: true });

    expect(departmentModuleRepository).toBeInstanceOf(DepartmentRepository);
    expect(userModuleRepository).toBeInstanceOf(DepartmentRepository);
    expect(userModuleRepository).not.toBe(departmentModuleRepository);
    expect(Reflect.get(updateUserUseCase, 'departmentRepository')).toBe(userModuleRepository);
    await expect(userModuleRepository.findById('missing-department')).resolves.toBeNull();
    expect(userFindOne).toHaveBeenCalledWith({ where: { id: 'missing-department' } });
    expect(departmentFindOne).not.toHaveBeenCalled();

    await testingModule.close();
  });
});
