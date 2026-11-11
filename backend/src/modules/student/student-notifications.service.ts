import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';

@Injectable()
export class StudentNotificationsService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(NotificationOutboxEntity)
    private readonly notificationRepository: Repository<NotificationOutboxEntity>,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getNotifications(studentId: string) {
    const student = await this.userRepository.findOne({ where: { id: studentId } });
    if (!student) return { notifications: [], unreadCount: 0 };

    const notifications = await this.notificationRepository.find({
      where: { recipientEmail: student.email },
      order: { createdAt: 'DESC' },
      take: 20,
    });

    const unreadCount = notifications.filter((notification) => !notification.readAt).length;

    return {
      notifications: notifications.map((notification) => ({
        id: notification.id,
        subject: notification.subject,
        body: notification.body,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
      })),
      unreadCount,
    };
  }

  async markNotificationRead(notificationId: string, studentId: string) {
    const student = await this.userRepository.findOne({ where: { id: studentId } });
    if (!student) return { success: false };

    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, recipientEmail: student.email },
    });
    if (notification && !notification.readAt) {
      notification.readAt = this.dateProvider.now();
      await this.notificationRepository.save(notification);
    }

    return { success: true };
  }
}
