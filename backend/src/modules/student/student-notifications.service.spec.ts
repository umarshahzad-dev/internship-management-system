import { describe, expect, it, vi } from 'vitest';
import { StudentNotificationsService } from './student-notifications.service';

function createService(options: {
  student?: { email: string } | null;
  notifications?: Array<Record<string, any>>;
  notification?: Record<string, any> | null;
} = {}) {
  const userRepository = {
    findOne: vi.fn().mockResolvedValue(options.student === undefined
      ? { email: 'student@example.edu' }
      : options.student),
  };
  const notificationRepository = {
    find: vi.fn().mockResolvedValue(options.notifications ?? []),
    findOne: vi.fn().mockResolvedValue(options.notification ?? null),
    save: vi.fn().mockImplementation(async (notification) => notification),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(new Date('2026-01-02T03:04:05.000Z')) };
  const notificationPort = {
    findStudentEmail: vi.fn().mockImplementation((studentId) => userRepository.findOne({ where: { id: studentId } })),
    findForRecipient: vi.fn().mockImplementation((recipientEmail) => notificationRepository.find({
      where: { recipientEmail },
      order: { createdAt: 'DESC' },
      take: 20,
    })),
    findOneForRecipient: vi.fn().mockImplementation((notificationId, recipientEmail) => notificationRepository.findOne({
      where: { id: notificationId, recipientEmail },
    })),
    save: vi.fn().mockImplementation((notification) => notificationRepository.save(notification)),
  };

  return {
    service: new StudentNotificationsService(
      notificationPort as never,
      dateProvider as never,
    ),
    userRepository,
    notificationRepository,
    dateProvider,
  };
}

describe('StudentNotificationsService', () => {
  it('returns an empty list when the student does not exist', async () => {
    const { service, notificationRepository } = createService({ student: null });

    await expect(service.getNotifications('missing-student')).resolves.toEqual({
      notifications: [],
      unreadCount: 0,
    });
    expect(notificationRepository.find).not.toHaveBeenCalled();
  });

  it('lists the latest 20 notifications for the student email and counts unread rows', async () => {
    const notifications = [
      { id: 'notification-1', subject: 'First', body: 'One', readAt: null, createdAt: new Date('2026-01-02') },
      { id: 'notification-2', subject: 'Second', body: 'Two', readAt: new Date('2026-01-03'), createdAt: new Date('2026-01-01') },
    ];
    const { service, notificationRepository } = createService({ notifications });

    await expect(service.getNotifications('student-1')).resolves.toEqual({
      notifications,
      unreadCount: 1,
    });
    expect(notificationRepository.find).toHaveBeenCalledWith({
      where: { recipientEmail: 'student@example.edu' },
      order: { createdAt: 'DESC' },
      take: 20,
    });
  });

  it('reports a missing student without looking up or saving notifications', async () => {
    const { service, notificationRepository } = createService({ student: null });

    await expect(service.markNotificationRead('notification-1', 'missing-student'))
      .resolves.toEqual({ success: false });
    expect(notificationRepository.findOne).not.toHaveBeenCalled();
    expect(notificationRepository.save).not.toHaveBeenCalled();
  });

  it('scopes read lookup to the student email and saves the current timestamp once', async () => {
    const notification = {
      id: 'notification-1',
      recipientEmail: 'student@example.edu',
      readAt: null,
    };
    const { service, notificationRepository, dateProvider } = createService({ notification });

    await expect(service.markNotificationRead('notification-1', 'student-1'))
      .resolves.toEqual({ success: true });

    expect(notificationRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'notification-1', recipientEmail: 'student@example.edu' },
    });
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(notification.readAt).toEqual(new Date('2026-01-02T03:04:05.000Z'));
    expect(notificationRepository.save).toHaveBeenCalledWith(notification);
  });

  it('does not rewrite an already-read or another-recipient notification', async () => {
    const alreadyRead = createService({
      notification: { id: 'notification-1', readAt: new Date('2025-12-01T00:00:00.000Z') },
    });
    await expect(alreadyRead.service.markNotificationRead('notification-1', 'student-1'))
      .resolves.toEqual({ success: true });
    expect(alreadyRead.dateProvider.now).not.toHaveBeenCalled();
    expect(alreadyRead.notificationRepository.save).not.toHaveBeenCalled();

    const anotherRecipient = createService({ notification: null });
    await expect(anotherRecipient.service.markNotificationRead('other-id', 'student-1'))
      .resolves.toEqual({ success: true });
    expect(anotherRecipient.notificationRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'other-id', recipientEmail: 'student@example.edu' },
    });
    expect(anotherRecipient.notificationRepository.save).not.toHaveBeenCalled();
  });
});
