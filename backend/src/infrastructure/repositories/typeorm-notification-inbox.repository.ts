import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { INotificationInboxRepository } from '../../application/ports/notification-inbox.repository.port';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';

@Injectable()
export class TypeOrmNotificationInboxRepository implements INotificationInboxRepository {
  constructor(
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepository: Repository<NotificationOutboxEntity>,
  ) {}

  async findLatestForRecipients(userId: string, email: string) {
    return this.outboxRepository
      .createQueryBuilder('n')
      .where('(n.recipient_user_id = :userId OR n.recipient_email = :email)', {
        userId,
        email,
      })
      .orderBy('n.created_at', 'DESC')
      .take(50)
      .getMany();
  }

  async markReadForRecipient(notificationId: string, userId: string, email: string) {
    const notification = await this.outboxRepository
      .createQueryBuilder('n')
      .where('n.id = :id AND (n.recipient_user_id = :userId OR n.recipient_email = :email)', {
        id: notificationId,
        userId,
        email,
      })
      .getOne();

    if (notification && !notification.readAt) {
      notification.readAt = new Date();
      await this.outboxRepository.save(notification);
    }
  }

  async markAllReadForRecipients(userId: string, email: string): Promise<void> {
    await this.outboxRepository
      .createQueryBuilder()
      .update(NotificationOutboxEntity)
      .set({ readAt: new Date() })
      .where(
        '(recipient_user_id = :userId OR recipient_email = :email) AND read_at IS NULL',
        { userId, email },
      )
      .execute();
  }
}
