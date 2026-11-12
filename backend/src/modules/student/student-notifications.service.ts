import { Injectable } from '@nestjs/common';
import { IStudentNotificationRepository } from '../../application/ports/student-notification-repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';

@Injectable()
export class StudentNotificationsService {
  constructor(
    private readonly notificationRepository: IStudentNotificationRepository,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getNotifications(studentId: string) {
    const student = await this.notificationRepository.findStudentEmail(studentId);
    if (!student) return { notifications: [], unreadCount: 0 };

    const notifications = await this.notificationRepository.findForRecipient(student.email);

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
    const student = await this.notificationRepository.findStudentEmail(studentId);
    if (!student) return { success: false };

    const notification = await this.notificationRepository.findOneForRecipient(notificationId, student.email);
    if (notification && !notification.readAt) {
      notification.readAt = this.dateProvider.now();
      await this.notificationRepository.save(notification);
    }

    return { success: true };
  }
}
