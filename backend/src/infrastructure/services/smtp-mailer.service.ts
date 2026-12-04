import { Injectable, Optional } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IEmailTransport } from '../../application/ports/email-transport.port';
import { NestApplicationLogger } from './nest-application-logger.service';

function parseBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return fallback;
}

function parsePositiveInt(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : fallback;
}

@Injectable()
export class SmtpMailerService extends IEmailTransport {
  private readonly logger: IApplicationLogger;
  private transporter: nodemailer.Transporter | null = null;

  constructor(
    private readonly config: IConfigProvider,
    @Optional() logger?: IApplicationLogger,
  ) {
    super();
    this.logger = logger ?? new NestApplicationLogger();
  }

  private async getTransporter(): Promise<nodemailer.Transporter> {
    if (!this.transporter) {
      const nodeEnv = await this.config.get<string>('NODE_ENV', 'development');
      const host = await this.config.get<string>('SMTP_HOST', 'mailpit');
      const port = parsePositiveInt(
        await this.config.get<number>('SMTP_PORT', 1025),
        1025,
      );
      const secure = parseBool(
        await this.config.get<string>('SMTP_SECURE', 'false'),
        false,
      );
      const defaultIgnoreTls =
        nodeEnv !== 'production' &&
        !secure &&
        (host === 'mailpit' || host === 'localhost' || host === '127.0.0.1');
      const rawIgnoreTls = await this.config.get<string>('SMTP_IGNORE_TLS');
      const ignoreTLS =
        nodeEnv === 'production'
          ? false
          : parseBool(rawIgnoreTls, defaultIgnoreTls);

      const user = (await this.config.get<string>('SMTP_USER', '')).trim();
      const pass = await this.config.get<string>('SMTP_PASS', '');
      const connectionTimeout = parsePositiveInt(
        await this.config.get<number>('SMTP_CONNECTION_TIMEOUT_MS', 10000),
        10000,
      );
      const greetingTimeout = parsePositiveInt(
        await this.config.get<number>('SMTP_GREETING_TIMEOUT_MS', 10000),
        10000,
      );
      const socketTimeout = parsePositiveInt(
        await this.config.get<number>('SMTP_SOCKET_TIMEOUT_MS', 15000),
        15000,
      );

      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        ignoreTLS,
        ...(user ? { auth: { user, pass } } : {}),
        connectionTimeout,
        greetingTimeout,
        socketTimeout,
      });
    }
    return this.transporter;
  }

  async sendRaw(to: string, subject: string, body: string): Promise<void> {
    const transporter = await this.getTransporter();
    const mailFrom =
      (await this.config.get<string>('MAIL_FROM', '')).trim() ||
      (await this.config.get<string>('SMTP_FROM', '')).trim() ||
      '"IMAS System" <noreply@imas.edu.tr>';

    try {
      await transporter.sendMail({
        from: mailFrom,
        to,
        subject,
        html: body,
      });
    } catch (error) {
      this.logger.error(SmtpMailerService.name, 'Failed to send email', error);
      throw error;
    }
  }
}
