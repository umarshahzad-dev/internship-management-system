import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UserController } from './user.controller';
import { RolesGuard } from './guards/roles.guard';
import { ListUsersUseCase } from '../../application/use-cases/user/list-users.use-case';
import { CreateUserUseCase } from '../../application/use-cases/user/create-user.use-case';
import { GetUserUseCase } from '../../application/use-cases/user/get-user.use-case';
import { UpdateUserUseCase } from '../../application/use-cases/user/update-user.use-case';
import { ImportUsersUseCase } from '../../application/use-cases/user/import-users.use-case';
import { UploadProfilePhotoUseCase } from '../../application/use-cases/user/upload-profile-photo.use-case';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { DepartmentRepository } from '../../infrastructure/repositories/department.repository';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { INotificationOutboxWriter } from '../../application/ports/notification-outbox-writer.port';
import { TypeOrmNotificationOutboxWriter } from '../../infrastructure/repositories/typeorm-notification-outbox-writer';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../application/ports/user-security-state.repository.port';
import { IPasswordHasher } from '../../application/ports/password-hasher.port';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IUserProvisioningPersistence } from '../../application/ports/user-provisioning-persistence.port';
import { TypeOrmUserProvisioningPersistence } from '../../infrastructure/repositories/typeorm-user-provisioning-persistence';
import { IUserImportCsvParser } from '../../application/ports/user-import-csv-parser.port';
import { PapaParseUserImportCsvParser } from '../../infrastructure/services/papaparse-user-import-csv-parser';

@Module({
  imports: [AuthModule, StorageModule, TypeOrmModule.forFeature([DepartmentEntity, NotificationOutboxEntity])],
  controllers: [UserController],
  providers: [
    RolesGuard,
    { provide: IUserProvisioningPersistence, useClass: TypeOrmUserProvisioningPersistence },
    { provide: IUserImportCsvParser, useClass: PapaParseUserImportCsvParser },
    {
      provide: ListUsersUseCase,
      useFactory: (users: IUserRepository) => new ListUsersUseCase(users),
      inject: [IUserRepository],
    },
    {
      provide: CreateUserUseCase,
      useFactory: (
        users: IUserRepository,
        securityStates: IUserSecurityStateRepository,
        passwordHasher: IPasswordHasher,
        dates: IDateProvider,
        outboxWriter: INotificationOutboxWriter,
        logger: IApplicationLogger,
        userProvisioningPersistence: IUserProvisioningPersistence,
      ) => new CreateUserUseCase(
        users,
        securityStates,
        passwordHasher,
        dates,
        outboxWriter,
        logger,
        userProvisioningPersistence,
      ),
      inject: [
        IUserRepository,
        IUserSecurityStateRepository,
        IPasswordHasher,
        IDateProvider,
        INotificationOutboxWriter,
        IApplicationLogger,
        IUserProvisioningPersistence,
      ],
    },
    {
      provide: GetUserUseCase,
      useFactory: (users: IUserRepository) => new GetUserUseCase(users),
      inject: [IUserRepository],
    },
    {
      provide: UpdateUserUseCase,
      useFactory: (
        users: IUserRepository,
        dates: IDateProvider,
        departments: IDepartmentRepository,
      ) => new UpdateUserUseCase(users, dates, departments),
      inject: [IUserRepository, IDateProvider, IDepartmentRepository],
    },
    {
      provide: ImportUsersUseCase,
      useFactory: (
        users: IUserRepository,
        securityStates: IUserSecurityStateRepository,
        departments: IDepartmentRepository,
        passwordHasher: IPasswordHasher,
        dates: IDateProvider,
        outboxWriter: INotificationOutboxWriter,
        logger: IApplicationLogger,
        userProvisioningPersistence: IUserProvisioningPersistence,
        csvParser: IUserImportCsvParser,
      ) => new ImportUsersUseCase(
        users,
        securityStates,
        departments,
        passwordHasher,
        dates,
        outboxWriter,
        logger,
        userProvisioningPersistence,
        csvParser,
      ),
      inject: [
        IUserRepository,
        IUserSecurityStateRepository,
        IDepartmentRepository,
        IPasswordHasher,
        IDateProvider,
        INotificationOutboxWriter,
        IApplicationLogger,
        IUserProvisioningPersistence,
        IUserImportCsvParser,
      ],
    },
    {
      provide: UploadProfilePhotoUseCase,
      useFactory: (users: IUserRepository, storage: IFileStorage) =>
        new UploadProfilePhotoUseCase(users, storage),
      inject: [IUserRepository, IFileStorage],
    },
    { provide: IDepartmentRepository, useClass: DepartmentRepository },
    { provide: INotificationOutboxWriter, useClass: TypeOrmNotificationOutboxWriter },
  ],
})
export class UserModule {}
