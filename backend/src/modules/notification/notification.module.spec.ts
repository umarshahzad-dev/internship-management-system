import { MODULE_METADATA } from '@nestjs/common/constants';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { INotificationInboxRepository } from '../../application/ports/notification-inbox.repository.port';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { TypeOrmNotificationInboxRepository } from '../../infrastructure/repositories/typeorm-notification-inbox.repository';
import { NotificationService } from './notification.service';
import { NotificationModule } from './notification.module';

describe('NotificationModule application wiring', () => {
  it('binds the inbox port to its TypeORM adapter and injects it into the service', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, NotificationModule) as Array<{
      provide?: unknown;
      useClass?: unknown;
      inject?: unknown[];
    }>;
    const binding = providers.find((provider) => provider.provide === INotificationInboxRepository);
    const testingModule = await Test.createTestingModule({
      providers: [
        binding as never,
        { provide: getRepositoryToken(NotificationOutboxEntity), useValue: {} },
        NotificationService,
      ],
    }).compile();

    expect(binding?.useClass).toBe(TypeOrmNotificationInboxRepository);
    expect(testingModule.get(INotificationInboxRepository)).toBeInstanceOf(
      TypeOrmNotificationInboxRepository,
    );
    expect(testingModule.get(NotificationService)).toBeInstanceOf(NotificationService);

    await testingModule.close();
  });
});
