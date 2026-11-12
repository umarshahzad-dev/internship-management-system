import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentController } from './department.controller';
import { ListDepartmentsUseCase } from '../../application/use-cases/department/list-departments.use-case';
import { CreateDepartmentUseCase } from '../../application/use-cases/department/create-department.use-case';
import { UpdateDepartmentUseCase } from '../../application/use-cases/department/update-department.use-case';
import { DeleteDepartmentUseCase } from '../../application/use-cases/department/delete-department.use-case';
import { DepartmentRepository } from '../../infrastructure/repositories/department.repository';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IDepartmentDeletionRepository } from '../../application/ports/department-deletion.repository.port';
import { TypeOrmDepartmentDeletionRepository } from '../../infrastructure/repositories/typeorm-department-deletion.repository';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../user/guards/roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([DepartmentEntity, UserEntity, InternshipEntity]), AuthModule],
  controllers: [DepartmentController],
  providers: [
    { provide: IDepartmentRepository, useClass: DepartmentRepository },
    {
      provide: IDepartmentDeletionRepository,
      useClass: TypeOrmDepartmentDeletionRepository,
    },
    { provide: IDateProvider, useClass: SystemDateProvider },
    {
      provide: ListDepartmentsUseCase,
      useFactory: (repository: IDepartmentRepository) => new ListDepartmentsUseCase(repository),
      inject: [IDepartmentRepository],
    },
    {
      provide: CreateDepartmentUseCase,
      useFactory: (repository: IDepartmentRepository, dates: IDateProvider) =>
        new CreateDepartmentUseCase(repository, dates),
      inject: [IDepartmentRepository, IDateProvider],
    },
    {
      provide: UpdateDepartmentUseCase,
      useFactory: (repository: IDepartmentRepository, dates: IDateProvider) =>
        new UpdateDepartmentUseCase(repository, dates),
      inject: [IDepartmentRepository, IDateProvider],
    },
    {
      provide: DeleteDepartmentUseCase,
      useFactory: (repository: IDepartmentDeletionRepository) =>
        new DeleteDepartmentUseCase(repository),
      inject: [IDepartmentDeletionRepository],
    },
    RolesGuard,
  ],
  exports: [IDepartmentRepository],
})
export class DepartmentModule {}
