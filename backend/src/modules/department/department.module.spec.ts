import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDepartmentDeletionRepository } from '../../application/ports/department-deletion.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { DeleteDepartmentUseCase } from '../../application/use-cases/department/delete-department.use-case';
import { ListDepartmentsUseCase } from '../../application/use-cases/department/list-departments.use-case';
import { DepartmentModule } from './department.module';

describe('DepartmentModule application wiring', () => {
  it('constructs the list use case from the department repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DepartmentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListDepartmentsUseCase);

    expect(binding?.inject).toEqual([IDepartmentRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListDepartmentsUseCase);
  });

  it('constructs the delete use case from the deletion repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DepartmentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DeleteDepartmentUseCase);

    expect(binding?.inject).toEqual([IDepartmentDeletionRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(DeleteDepartmentUseCase);
  });
});
