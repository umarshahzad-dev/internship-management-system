import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IDepartmentDeletionRepository } from '../../application/ports/department-deletion.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { CreateDepartmentUseCase } from '../../application/use-cases/department/create-department.use-case';
import { DeleteDepartmentUseCase } from '../../application/use-cases/department/delete-department.use-case';
import { ListDepartmentsUseCase } from '../../application/use-cases/department/list-departments.use-case';
import { UpdateDepartmentUseCase } from '../../application/use-cases/department/update-department.use-case';
import { DepartmentModule } from './department.module';

describe('DepartmentModule application wiring', () => {
  function getProvider(token: unknown) {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DepartmentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    return providers.find((provider) => provider.provide === token);
  }

  it('constructs the list use case from the department repository port', () => {
    const binding = getProvider(ListDepartmentsUseCase);

    expect(binding?.inject).toEqual([IDepartmentRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListDepartmentsUseCase);
  });

  it.each([
    ['create', CreateDepartmentUseCase],
    ['update', UpdateDepartmentUseCase],
  ])('constructs the department %s use case from the repository and date ports', (_name, useCase) => {
    const binding = getProvider(useCase);

    expect(binding?.inject).toEqual([IDepartmentRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(useCase);
  });

  it('constructs the delete use case from the deletion repository port', () => {
    const binding = getProvider(DeleteDepartmentUseCase);

    expect(binding?.inject).toEqual([IDepartmentDeletionRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(DeleteDepartmentUseCase);
  });
});
