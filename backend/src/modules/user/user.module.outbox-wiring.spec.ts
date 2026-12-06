import { Module, type Provider, type Type } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { INotificationOutboxWriter } from '../../application/ports/notification-outbox-writer.port';
import { IPasswordHasher } from '../../application/ports/password-hasher.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../application/ports/user-security-state.repository.port';
import { IUserProvisioningPersistence } from '../../application/ports/user-provisioning-persistence.port';
import { IUserImportCsvParser } from '../../application/ports/user-import-csv-parser.port';
import { CreateUserUseCase } from '../../application/use-cases/user/create-user.use-case';
import { ImportUsersUseCase } from '../../application/use-cases/user/import-users.use-case';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { PlatformModule } from '../../infrastructure/platform/platform.module';
import { TypeOrmNotificationOutboxWriter } from '../../infrastructure/repositories/typeorm-notification-outbox-writer';
import { UserModule } from './user.module';

describe('UserModule notification outbox wiring', () => {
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

  it('resolves the TypeORM writer and injects it into both user creation use cases', async () => {
    class UserOutboxProviderScope {}
    Module({
      providers: [
        getBinding(UserModule, INotificationOutboxWriter),
        getBinding(UserModule, CreateUserUseCase),
        getBinding(UserModule, ImportUsersUseCase),
        { provide: IUserRepository, useValue: {} },
        { provide: IUserSecurityStateRepository, useValue: {} },
        { provide: IDepartmentRepository, useValue: {} },
        { provide: IPasswordHasher, useValue: {} },
        { provide: IDateProvider, useValue: {} },
        { provide: IUserProvisioningPersistence, useValue: {} },
        { provide: IUserImportCsvParser, useValue: { parse: () => [] } },
        {
          provide: getRepositoryToken(NotificationOutboxEntity),
          useValue: { save: vi.fn() },
        },
      ],
      exports: [CreateUserUseCase, ImportUsersUseCase, INotificationOutboxWriter],
    })(UserOutboxProviderScope);

    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule, UserOutboxProviderScope],
    }).compile();

    const outboxWriter = testingModule.get(INotificationOutboxWriter);
    const createUserUseCase = testingModule.get(CreateUserUseCase);
    const importUsersUseCase = testingModule.get(ImportUsersUseCase);

    expect(outboxWriter).toBeInstanceOf(TypeOrmNotificationOutboxWriter);
    expect(Reflect.get(createUserUseCase, 'outboxWriter')).toBe(outboxWriter);
    expect(Reflect.get(importUsersUseCase, 'outboxWriter')).toBe(outboxWriter);

    await testingModule.close();
  });
});
