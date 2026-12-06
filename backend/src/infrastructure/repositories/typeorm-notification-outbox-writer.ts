import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { INotificationOutboxWriter, PendingNotificationEmail } from '../../application/ports/notification-outbox-writer.port';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';

@Injectable()
export class TypeOrmNotificationOutboxWriter implements INotificationOutboxWriter {
  constructor(
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepository: Repository<NotificationOutboxEntity>,
  ) {}

  async savePending(message: PendingNotificationEmail): Promise<void> {
    await this.outboxRepository.save({
      recipientEmail: message.recipientEmail,
      subject: message.subject,
      body: message.body,
      status: OutboxStatus.PENDING,
    });
  }
}
