export interface NotificationInboxRecord {
  id: string;
  subject: string;
  body: string;
  linkRoute: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export abstract class INotificationInboxRepository {
  abstract findLatestForRecipients(
    userId: string,
    email: string,
  ): Promise<NotificationInboxRecord[]>;

  abstract markReadForRecipient(
    notificationId: string,
    userId: string,
    email: string,
  ): Promise<void>;

  abstract markAllReadForRecipients(userId: string, email: string): Promise<void>;
}
