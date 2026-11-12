import { Injectable } from '@nestjs/common';
import { INotificationInboxRepository } from '../../application/ports/notification-inbox.repository.port';

@Injectable()
export class NotificationService {
  constructor(
    private readonly inboxRepository: INotificationInboxRepository,
  ) {}

  async getMyNotifications(userId: string, email: string) {
    const notifications = await this.inboxRepository.findLatestForRecipients(userId, email);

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
    await this.inboxRepository.markReadForRecipient(id, userId, email);
    return { success: true };
  }

  async markAllRead(userId: string, email: string) {
    await this.inboxRepository.markAllReadForRecipients(userId, email);
    return { success: true };
  }
}
