export interface PendingNotificationEmail {
  recipientEmail: string;
  subject: string;
  body: string;
}

export abstract class INotificationOutboxWriter {
  abstract savePending(
    message: PendingNotificationEmail,
  ): Promise<void>;
}
