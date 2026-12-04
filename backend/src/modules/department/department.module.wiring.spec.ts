import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IDepartmentDeletionRepository } from '../../application/ports/department-deletion.repository.port'
import { IDepartmentRepository } from '../../application/ports/department.repository.port'
import { CreateDepartmentUseCase } from '../../application/use-cases/department/create-department.use-case'
import { DeleteDepartmentUseCase } from '../../application/use-cases/department/delete-department.use-case'
import { ListDepartmentsUseCase } from '../../application/use-cases/department/list-departments.use-case'
import { UpdateDepartmentUseCase } from '../../application/use-cases/department/update-department.use-case'
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity'
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity'
import { UserEntity } from '../../infrastructure/database/entities/user.entity'
import { DepartmentRepository } from '../../infrastructure/repositories/department.repository'
import { TypeOrmDepartmentDeletionRepository } from '../../infrastructure/repositories/typeorm-department-deletion.repository'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { DepartmentModule } from './department.module'

describe('DepartmentModule provider wiring', () => {
  it('resolves department adapters, date provider, and application use cases', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DepartmentModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(DepartmentEntity), useValue: {} },
        { provide: getRepositoryToken(UserEntity), useValue: {} },
        { provide: getRepositoryToken(InternshipEntity), useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IDepartmentRepository)).toBeInstanceOf(DepartmentRepository)
    expect(testingModule.get(IDepartmentDeletionRepository)).toBeInstanceOf(
      TypeOrmDepartmentDeletionRepository,
    )
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(ListDepartmentsUseCase)).toBeInstanceOf(ListDepartmentsUseCase)
    expect(testingModule.get(CreateDepartmentUseCase)).toBeInstanceOf(CreateDepartmentUseCase)
    expect(testingModule.get(UpdateDepartmentUseCase)).toBeInstanceOf(UpdateDepartmentUseCase)
    expect(testingModule.get(DeleteDepartmentUseCase)).toBeInstanceOf(DeleteDepartmentUseCase)

    await testingModule.close()
  })
})
