import { describe, expect, it, vi } from 'vitest';
import { NotificationOutboxEntity, OutboxStatus } from '../database/entities/notification-outbox.entity';
import { TypeOrmNotificationOutboxWriter } from './typeorm-notification-outbox-writer';

describe('TypeOrmNotificationOutboxWriter', () => {
  it('saves the same pending outbox fields supplied by the caller', async () => {
    const repository = { save: vi.fn().mockResolvedValue(new NotificationOutboxEntity()) };
    const writer = new TypeOrmNotificationOutboxWriter(repository as any);
    const message = {
      recipientEmail: 'student@example.edu',
      subject: 'Account created',
      body: '<p>Welcome</p>',
    };

    await writer.savePending(message);

    expect(repository.save).toHaveBeenCalledWith({
      ...message,
      status: OutboxStatus.PENDING,
    });
  });

  it('propagates outbox persistence failures', async () => {
    const persistenceError = new Error('outbox unavailable');
    const repository = { save: vi.fn().mockRejectedValue(persistenceError) };
    const writer = new TypeOrmNotificationOutboxWriter(repository as any);

    await expect(
      writer.savePending({
        recipientEmail: 'student@example.edu',
        subject: 'Account created',
        body: '<p>Welcome</p>',
      }),
    ).rejects.toBe(persistenceError);
  });
});
