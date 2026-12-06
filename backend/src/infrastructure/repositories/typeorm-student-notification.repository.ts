import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IStudentNotificationRepository } from '../../application/ports/student-notification-repository.port';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmStudentNotificationRepository implements IStudentNotificationRepository {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(NotificationOutboxEntity) private readonly notifications: Repository<NotificationOutboxEntity>,
  ) {}

  findStudentEmail(studentId: string) {
    return this.users.findOne({ where: { id: studentId } });
  }

  findForRecipient(recipientEmail: string) {
    return this.notifications.find({
      where: { recipientEmail },
      order: { createdAt: 'DESC' },
      take: 20,
    });
  }

  findOneForRecipient(notificationId: string, recipientEmail: string) {
    return this.notifications.findOne({ where: { id: notificationId, recipientEmail } });
  }

  save(notification: Parameters<IStudentNotificationRepository['save']>[0]) {
    return this.notifications.save(notification);
  }
}
