import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { OutboxEmailSenderService } from '../../infrastructure/services/outbox-email-sender.service';
import { SmtpMailerService } from '../../infrastructure/services/smtp-mailer.service';
import { OutboxProcessorCron } from '../../infrastructure/workers/outbox-processor.cron';
import { IEmailSender } from '../../application/ports/email-sender.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service';
import { NotificationController } from './notification.controller';
import { NotificationService } from '../../application/services/notification.service';
import { AuthModule } from '../auth/auth.module';
import { INotificationInboxRepository } from '../../application/ports/notification-inbox.repository.port';
import { TypeOrmNotificationInboxRepository } from '../../infrastructure/repositories/typeorm-notification-inbox.repository';

@Global()
@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([NotificationOutboxEntity]),
  ],
  controllers: [NotificationController],
  providers: [
    {
      provide: NotificationService,
      useFactory: (inboxRepository: INotificationInboxRepository) =>
        new NotificationService(inboxRepository),
      inject: [INotificationInboxRepository],
    },
    { provide: INotificationInboxRepository, useClass: TypeOrmNotificationInboxRepository },
    {
      provide: IEmailSender,
      useClass: OutboxEmailSenderService,
    },
    {
      provide: IConfigProvider,
      useClass: EnvConfigProvider,
    },
    SmtpMailerService,
    OutboxProcessorCron,
  ],
  exports: [IEmailSender, NotificationService],
})
export class NotificationModule {}
