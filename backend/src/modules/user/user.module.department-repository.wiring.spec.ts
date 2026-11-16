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
import { UserModule } from './user.module';

describe('UserModule department repository wiring', () => {
  it('injects the module-local department adapter into UpdateUserUseCase', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, UserModule) as Provider[];
    const departmentBinding = providers.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === IDepartmentRepository,
    );
    expect(departmentBinding).toBeDefined();
    const findOne = vi.fn().mockResolvedValue(null);
    const testingModule = await Test.createTestingModule({
      providers: [
        departmentBinding!,
        UpdateUserUseCase,
        { provide: IUserRepository, useValue: {} },
        { provide: IDateProvider, useValue: {} },
        {
          provide: getRepositoryToken(DepartmentEntity),
          useValue: { findOne },
        },
      ],
    }).compile();

    const departmentRepository = testingModule.get(IDepartmentRepository);
    const updateUserUseCase = testingModule.get(UpdateUserUseCase);

    expect(departmentRepository).toBeInstanceOf(DepartmentRepository);
    expect(Reflect.get(updateUserUseCase, 'departmentRepository')).toBe(departmentRepository);
    await expect(departmentRepository.findById('missing-department')).resolves.toBeNull();
    expect(findOne).toHaveBeenCalledWith({ where: { id: 'missing-department' } });

    await testingModule.close();
  });
});
