import { Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  IUserProvisioningPersistence,
  ProvisionUserInput,
} from '../../application/ports/user-provisioning-persistence.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { User } from '../../domain/entities/user.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';
import { UserSecurityStateEntity } from '../database/entities/user-security-state.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UserSecurityStateMapper } from '../mappers/user-security-state.mapper';
import { UserMapper } from '../mappers/user.mapper';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

@Injectable()
export class TypeOrmUserProvisioningPersistence extends IUserProvisioningPersistence {
  constructor(@Optional() private readonly dataSource?: DataSource) {
    super();
  }

  async provisionUser(input: ProvisionUserInput): Promise<User> {
    if (!this.dataSource) {
      throw new Error('DataSource is required for TypeOrmUserProvisioningPersistence');
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const userEntity = UserMapper.toPersistence(input.user);
        const savedUserEntity = await manager.save(UserEntity, userEntity);

        const securityEntity = UserSecurityStateMapper.toPersistence(input.securityState);
        await manager.save(UserSecurityStateEntity, securityEntity);

        if (input.outboxMessage) {
          const outboxEntity = manager.create(NotificationOutboxEntity, {
            recipientUserId: savedUserEntity.id,
            recipientEmail: input.outboxMessage.recipientEmail,
            subject: input.outboxMessage.subject,
            body: input.outboxMessage.body,
            status: OutboxStatus.PENDING,
            retryCount: 0,
            lastError: null,
          });
          await manager.save(NotificationOutboxEntity, outboxEntity);
        }

        return UserMapper.toDomain(savedUserEntity);
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainException(
          'CONFLICT',
          'User with this email already exists',
        );
      }
      throw error;
    }
  }
}
