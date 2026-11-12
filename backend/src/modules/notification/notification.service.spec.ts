import { describe, expect, it, vi } from 'vitest';
import { NotificationInboxRecord } from '../../application/ports/notification-inbox.repository.port';
import { NotificationService } from './notification.service';

function createService(options: { notifications?: NotificationInboxRecord[] } = {}) {
  const inboxRepository = {
    findLatestForRecipients: vi.fn().mockResolvedValue(options.notifications ?? []),
    markReadForRecipient: vi.fn().mockResolvedValue(undefined),
    markAllReadForRecipients: vi.fn().mockResolvedValue(undefined),
  };

  return {
    service: new NotificationService(inboxRepository as never),
    inboxRepository,
  };
}

describe('NotificationService', () => {
  it('preserves the notification response projection and unread count', async () => {
    const createdAt = new Date('2026-01-02T03:04:05.000Z');
    const readAt = new Date('2026-01-03T04:05:06.000Z');
    const notifications: NotificationInboxRecord[] = [
      { id: 'n-1', subject: 'First', body: 'Body one', linkRoute: '/first', readAt: null, createdAt },
      { id: 'n-2', subject: 'Second', body: 'Body two', linkRoute: null, readAt, createdAt },
    ];
    const { service, inboxRepository } = createService({ notifications });

    await expect(service.getMyNotifications('user-1', 'student@example.edu')).resolves.toEqual({
      notifications: [
        {
          id: 'n-1', title: 'First', subject: 'First', body: 'Body one',
          linkRoute: '/first', readAt: null, createdAt: createdAt.toISOString(),
        },
        {
          id: 'n-2', title: 'Second', subject: 'Second', body: 'Body two',
          linkRoute: null, readAt: readAt.toISOString(), createdAt: createdAt.toISOString(),
        },
      ],
      unreadCount: 1,
    });
    expect(inboxRepository.findLatestForRecipients).toHaveBeenCalledWith(
      'user-1',
      'student@example.edu',
    );
  });

  it('preserves success responses while delegating read commands unchanged', async () => {
    const { service, inboxRepository } = createService();

    await expect(service.markRead('n-1', 'user-1', 'student@example.edu'))
      .resolves.toEqual({ success: true });
    expect(inboxRepository.markReadForRecipient).toHaveBeenCalledWith(
      'n-1', 'user-1', 'student@example.edu',
    );

    await expect(service.markAllRead('user-1', 'student@example.edu'))
      .resolves.toEqual({ success: true });
    expect(inboxRepository.markAllReadForRecipients).toHaveBeenCalledWith(
      'user-1', 'student@example.edu',
    );
  });

  it('continues propagating repository failures', async () => {
    const { service, inboxRepository } = createService();
    inboxRepository.findLatestForRecipients.mockRejectedValue(new Error('database unavailable'));

    await expect(service.getMyNotifications('user-1', 'student@example.edu'))
      .rejects.toThrow('database unavailable');
  });
});
