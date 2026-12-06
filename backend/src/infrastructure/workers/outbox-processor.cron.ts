import { Injectable, Optional } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository, DataSource } from 'typeorm';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IEmailTransport } from '../../application/ports/email-transport.port';
import { runWithRequestContext } from '../../common/observability/request-context';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';
import { NestApplicationLogger } from '../services/nest-application-logger.service';

@Injectable()
export class OutboxProcessorCron {
  private readonly logger: IApplicationLogger;
  private isProcessing = false;

  constructor(
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepository: Repository<NotificationOutboxEntity>,
    private readonly emailTransport: IEmailTransport,
    private readonly dataSource: DataSource,
    @Optional() logger?: IApplicationLogger,
  ) {
    this.logger = logger ?? new NestApplicationLogger();
  }

  @Cron(CronExpression.EVERY_10_SECONDS)
  async processOutbox(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    const correlationId = `outbox-${randomUUID()}`;
    await runWithRequestContext({ correlationId }, async () => {
      try {
        const stuckThreshold = new Date(Date.now() - 5 * 60 * 1000);
        await this.outboxRepository
          .createQueryBuilder()
          .update(NotificationOutboxEntity)
          .set({ status: OutboxStatus.PENDING })
          .where('status = :status', { status: OutboxStatus.PROCESSING })
          .andWhere('updated_at < :threshold', { threshold: stuckThreshold })
          .execute();

        const pendingEmails = await this.claimPending(50);
        for (let offset = 0; offset < pendingEmails.length; offset += 10) {
          await Promise.all(
            pendingEmails.slice(offset, offset + 10).map((email) => this.processEmail(email)),
          );
        }
      } catch (error) {
        this.logger.error(OutboxProcessorCron.name, 'Error processing outbox', error);
      } finally {
        this.isProcessing = false;
      }
    });
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async purgeOldNotifications(): Promise<void> {
    const correlationId = `outbox-purge-${randomUUID()}`;
    await runWithRequestContext({ correlationId }, async () => {
      try {
        const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        const result = await this.outboxRepository
          .createQueryBuilder()
          .delete()
          .from(NotificationOutboxEntity)
          .where('created_at < :ninetyDaysAgo', { ninetyDaysAgo })
          .execute();
        this.logger.log(
          OutboxProcessorCron.name,
          `Purged ${result.affected || 0} notification outbox records older than 90 days.`,
          { purgedCount: result.affected || 0 },
        );
      } catch (error) {
        this.logger.error(
          OutboxProcessorCron.name,
          'Error purging old notification records',
          error,
        );
      }
    });
  }

  private async claimPending(limit: number): Promise<NotificationOutboxEntity[]> {
    const rawResult = await this.dataSource.query(
      `WITH claimed AS (SELECT id FROM notification_outbox WHERE status = $1 AND retry_count < 3 ORDER BY created_at ASC FOR UPDATE SKIP LOCKED LIMIT $2)
       UPDATE notification_outbox n SET status = $3, updated_at = NOW() FROM claimed WHERE n.id = claimed.id RETURNING n.*`,
      [OutboxStatus.PENDING, limit, OutboxStatus.PROCESSING],
    );
    const rows: Record<string, unknown>[] =
      Array.isArray(rawResult) && Array.isArray(rawResult[0])
        ? (rawResult[0] as Record<string, unknown>[])
        : ((rawResult?.rows ?? rawResult) as Record<string, unknown>[]);

    return rows.map((row: Record<string, unknown>) => {
      const entity = new NotificationOutboxEntity();
      Object.assign(entity, {
        id: String(row.id ?? row.ID ?? ''),
        recipientEmail: String(row.recipient_email ?? row.recipientEmail ?? ''),
        subject: String(row.subject ?? ''),
        body: String(row.body ?? ''),
        status: row.status as OutboxStatus,
        retryCount: Number(row.retry_count ?? row.retryCount ?? 0),
        lastError:
          row.last_error == null && row.lastError == null
            ? null
            : String(row.last_error ?? row.lastError),
        createdAt:
          row.created_at instanceof Date ? row.created_at : new Date(String(row.created_at)),
        updatedAt:
          row.updated_at instanceof Date ? row.updated_at : new Date(String(row.updated_at)),
      });
      return entity;
    });
  }

  private async processEmail(email: NotificationOutboxEntity): Promise<void> {
    if (!email.id || !email.recipientEmail) {
      this.logger.warn(OutboxProcessorCron.name, 'Skipping malformed outbox record', {
        outboxId: email.id || '<unknown>',
      });
      return;
    }
    try {
      await this.emailTransport.sendRaw(email.recipientEmail, email.subject, email.body);
      email.status = OutboxStatus.SENT;
      email.lastError = null;
    } catch (error: unknown) {
      email.retryCount += 1;
      email.lastError = error instanceof Error ? error.message : String(error);
      email.status = email.retryCount >= 3 ? OutboxStatus.FAILED : OutboxStatus.PENDING;
    }
    await this.outboxRepository.update(email.id, {
      status: email.status,
      retryCount: email.retryCount,
      lastError: email.lastError,
    });
  }
}
