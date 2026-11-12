import { describe, expect, it, vi, afterEach } from 'vitest';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { TypeOrmNotificationInboxRepository } from './typeorm-notification-inbox.repository';

function createRepository(options: {
  notifications?: any[];
  notification?: any | null;
  queryMode?: 'list' | 'one';
} = {}) {
  const listQuery = {
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    take: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockResolvedValue(options.notifications ?? []),
  };
  const oneQuery = {
    where: vi.fn().mockReturnThis(),
    getOne: vi.fn().mockResolvedValue(options.notification ?? null),
  };
  const updateQuery = {
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const typeormRepository = {
    createQueryBuilder: vi.fn().mockImplementation((alias?: string) => {
      if (!alias) return updateQuery;
      return options.queryMode === 'one' ? oneQuery : listQuery;
    }),
    save: vi.fn().mockImplementation(async (notification) => notification),
  };

  return {
    adapter: new TypeOrmNotificationInboxRepository(typeormRepository as never),
    typeormRepository,
    listQuery,
    oneQuery,
    updateQuery,
  };
}

describe('TypeOrmNotificationInboxRepository', () => {
  afterEach(() => vi.useRealTimers());

  it('uses the existing recipient OR filter, newest-first order, and 50-row limit', async () => {
    const rows = [{ id: 'n-1', subject: 'First', readAt: null, createdAt: new Date() }];
    const { adapter, typeormRepository, listQuery } = createRepository({ notifications: rows });

    await expect(adapter.findLatestForRecipients('user-1', 'student@example.edu')).resolves.toBe(rows);

    expect(typeormRepository.createQueryBuilder).toHaveBeenCalledWith('n');
    expect(listQuery.where).toHaveBeenCalledWith(
      '(n.recipient_user_id = :userId OR n.recipient_email = :email)',
      { userId: 'user-1', email: 'student@example.edu' },
    );
    expect(listQuery.orderBy).toHaveBeenCalledWith('n.created_at', 'DESC');
    expect(listQuery.take).toHaveBeenCalledWith(50);
  });

  it('saves only an owned unread notification with the current timestamp', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-03T04:05:06.000Z'));
    const notification = { id: 'n-1', readAt: null };
    const { adapter, typeormRepository, oneQuery } = createRepository({
      notification,
      queryMode: 'one',
    });

    await adapter.markReadForRecipient('n-1', 'user-1', 'student@example.edu');

    expect(oneQuery.where).toHaveBeenCalledWith(
      'n.id = :id AND (n.recipient_user_id = :userId OR n.recipient_email = :email)',
      { id: 'n-1', userId: 'user-1', email: 'student@example.edu' },
    );
    expect(notification.readAt).toEqual(new Date('2026-02-03T04:05:06.000Z'));
    expect(typeormRepository.save).toHaveBeenCalledWith(notification);
  });

  it('does not save when the notification is missing or already read', async () => {
    const missing = createRepository({ notification: null, queryMode: 'one' });
    await missing.adapter.markReadForRecipient('missing', 'user-1', 'student@example.edu');
    expect(missing.typeormRepository.save).not.toHaveBeenCalled();

    const alreadyRead = createRepository({
      notification: { id: 'n-1', readAt: new Date('2025-12-01T00:00:00.000Z') },
      queryMode: 'one',
    });
    await alreadyRead.adapter.markReadForRecipient('n-1', 'user-1', 'student@example.edu');
    expect(alreadyRead.typeormRepository.save).not.toHaveBeenCalled();
  });

  it('updates all unread rows for either recipient using the existing query', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-03T04:05:06.000Z'));
    const { adapter, updateQuery } = createRepository();

    await adapter.markAllReadForRecipients('user-1', 'student@example.edu');

    expect(updateQuery.update).toHaveBeenCalledWith(NotificationOutboxEntity);
    expect(updateQuery.set).toHaveBeenCalledWith({ readAt: new Date('2026-02-03T04:05:06.000Z') });
    expect(updateQuery.where).toHaveBeenCalledWith(
      '(recipient_user_id = :userId OR recipient_email = :email) AND read_at IS NULL',
      { userId: 'user-1', email: 'student@example.edu' },
    );
    expect(updateQuery.execute).toHaveBeenCalledOnce();
  });
});
