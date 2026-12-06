export interface StudentNotificationRecord {
  id: string;
  subject: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
  recipientEmail?: string;
}

export abstract class IStudentNotificationRepository {
  abstract findStudentEmail(studentId: string): Promise<{ email: string } | null>;
  abstract findForRecipient(recipientEmail: string): Promise<StudentNotificationRecord[]>;
  abstract findOneForRecipient(
    notificationId: string,
    recipientEmail: string,
  ): Promise<StudentNotificationRecord | null>;
  abstract save(notification: StudentNotificationRecord): Promise<StudentNotificationRecord>;
}
