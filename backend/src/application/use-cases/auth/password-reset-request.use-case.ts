import { randomUUID } from 'crypto';
import { hashAuthToken } from './hash-auth-token';
import { PasswordResetToken } from '../../../domain/entities/password-reset-token.entity';
import { Email } from '../../../domain/value-objects/email.vo';
import { IUserRepository } from '../../ports/user.repository.port';
import { IPasswordResetTokenRepository } from '../../ports/password-reset-token.repository.port';
import { IEmailSender } from '../../ports/email-sender.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { escapeHtml } from '../../../common/utils/html-escape';

export interface PasswordResetRequestInput {
  email: string;
}

export class PasswordResetRequestUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordResetTokenRepository: IPasswordResetTokenRepository,
    private readonly emailSender: IEmailSender,
    private readonly dateProvider: IDateProvider,
    private readonly config: IConfigProvider,
    private readonly logger: IApplicationLogger,
  ) {}

  async execute(input: PasswordResetRequestInput): Promise<void> {
    const email = new Email(input.email);
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      return;
    }

    const now = this.dateProvider.now();
    const plainToken =
      randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
    const tokenHash = hashAuthToken(plainToken);
    const lifetimeSeconds = await this.config.get<number>(
      'auth.password_reset_lifetime_seconds',
      3600,
    );
    const expiresAt = new Date(now.getTime() + lifetimeSeconds * 1000);

    const resetToken = new PasswordResetToken(
      randomUUID(),
      user.id,
      tokenHash,
      expiresAt,
      null,
      now,
    );
    await this.passwordResetTokenRepository.create(resetToken);

    const rawFrontendUrl =
      (await this.config.get<string>('FRONTEND_URL', '')) ||
      (await this.config.get<string>('FRONTEND_URLS', 'http://localhost:5183'));
    const frontendUrl = rawFrontendUrl.split(',')[0].trim() || 'http://localhost:5183';
    const resetLink = `${frontendUrl}/reset-password?token=${plainToken}`;

    try {
      await this.emailSender.send({
        to: user.email.toValue(),
        subject: 'Password Reset Request',
        html: `<p>Click <a href="${escapeHtml(resetLink)}">here</a> to reset your password.</p>`,
      });
    } catch (error) {
      // Log the failure; do not reveal whether the email exists.
      this.logger.error(
        PasswordResetRequestUseCase.name,
        `Failed to send password reset email to ${user.email.toValue()}`,
        error instanceof Error ? error.stack : error,
      );
    }
  }
}
