import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentNotificationRepository } from './typeorm-student-notification.repository';

describe('TypeOrmStudentNotificationRepository', () => {
  it('loads student email by id', async () => {
    const users = { findOne: vi.fn() };
    const notifications = { find: vi.fn(), findOne: vi.fn(), save: vi.fn() };
    const repository = new TypeOrmStudentNotificationRepository(users as never, notifications as never);
    const student = { email: 'student@example.test' };
    users.findOne.mockResolvedValue(student);

    await expect(repository.findStudentEmail('student-1')).resolves.toBe(student);
    expect(users.findOne).toHaveBeenCalledWith({ where: { id: 'student-1' } });
  });

  it('loads the latest 20 notifications for the recipient email', async () => {
    const users = { findOne: vi.fn() };
    const notifications = { find: vi.fn().mockResolvedValue([]), findOne: vi.fn(), save: vi.fn() };
    const repository = new TypeOrmStudentNotificationRepository(users as never, notifications as never);

    await expect(repository.findForRecipient('student@example.test')).resolves.toEqual([]);
    expect(notifications.find).toHaveBeenCalledWith({
      where: { recipientEmail: 'student@example.test' },
      order: { createdAt: 'DESC' },
      take: 20,
    });
  });

  it('scopes a notification read lookup to id and recipient email and saves it unchanged', async () => {
    const users = { findOne: vi.fn() };
    const notification = { id: 'notification-1', recipientEmail: 'student@example.test', readAt: null };
    const notifications = {
      find: vi.fn(),
      findOne: vi.fn().mockResolvedValue(notification),
      save: vi.fn().mockImplementation(async (value) => value),
    };
    const repository = new TypeOrmStudentNotificationRepository(users as never, notifications as never);

    await expect(repository.findOneForRecipient('notification-1', 'student@example.test')).resolves.toBe(notification);
    await expect(repository.save(notification as never)).resolves.toBe(notification);
    expect(notifications.findOne).toHaveBeenCalledWith({
      where: { id: 'notification-1', recipientEmail: 'student@example.test' },
    });
    expect(notifications.save).toHaveBeenCalledWith(notification);
  });
});
