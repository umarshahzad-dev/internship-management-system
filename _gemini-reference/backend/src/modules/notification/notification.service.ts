import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepo: Repository<NotificationOutboxEntity>,
  ) {}

  async getMyNotifications(userId: string, email: string) {
    const notifications = await this.outboxRepo
      .createQueryBuilder('n')
      .where('(n.recipient_user_id = :userId OR n.recipient_email = :email)', {
        userId,
        email,
      })
      .orderBy('n.created_at', 'DESC')
      .take(50)
      .getMany();

    const unreadCount = notifications.filter((n) => !n.readAt).length;

    return {
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.subject,
        subject: n.subject,
        body: n.body,
        linkRoute: n.linkRoute,
        readAt: n.readAt ? n.readAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount,
    };
  }

  async markRead(id: string, userId: string, email: string) {
    const notification = await this.outboxRepo
      .createQueryBuilder('n')
      .where('n.id = :id AND (n.recipient_user_id = :userId OR n.recipient_email = :email)', {
        id,
        userId,
        email,
      })
      .getOne();

    if (notification && !notification.readAt) {
      notification.readAt = new Date();
      await this.outboxRepo.save(notification);
    }
    return { success: true };
  }

  async markAllRead(userId: string, email: string) {
    await this.outboxRepo
      .createQueryBuilder()
      .update(NotificationOutboxEntity)
      .set({ readAt: new Date() })
      .where(
        '(recipient_user_id = :userId OR recipient_email = :email) AND read_at IS NULL',
        { userId, email },
      )
      .execute();

    return { success: true };
  }
}
