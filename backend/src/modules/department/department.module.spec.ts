import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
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
});
