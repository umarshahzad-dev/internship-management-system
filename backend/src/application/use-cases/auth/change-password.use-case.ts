import { Password } from '../../../domain/value-objects/password.vo';
import { IUserRepository } from '../../ports/user.repository.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { ISessionRepository } from '../../ports/session.repository.port';
import { IRefreshTokenRepository } from '../../ports/refresh-token.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';

export interface ChangePasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
  currentSessionId?: string;
}

export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly sessionRepository?: ISessionRepository,
    private readonly refreshTokenRepository?: IRefreshTokenRepository,
    private readonly dateProvider?: IDateProvider,
  ) {}

  async execute(input: ChangePasswordInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new DomainException('USER_NOT_FOUND', 'Kullanıcı bulunamadı');
    }

    const isValid = await this.passwordHasher.verify(
      input.currentPassword,
      user.passwordHash,
    );
    if (!isValid) {
      throw new DomainException(
        'INVALID_CURRENT_PASSWORD',
        'Mevcut şifre hatalı',
      );
    }

    let validPassword: Password;
    try {
      validPassword = new Password(input.newPassword);
    } catch (err: unknown) {
      throw new DomainException(
        'INVALID_PASSWORD',
        err instanceof Error ? err.message : 'Yeni şifre kurallara uygun değil',
      );
    }

    const newHash = await this.passwordHasher.hash(validPassword.toValue());
    user.updatePasswordHash(newHash);
    user.clearMustChangePassword();
    await this.userRepository.update(user);

    // Revoke all other sessions/refresh tokens (or all if currentSessionId is absent)
    const now = this.dateProvider ? this.dateProvider.now() : new Date();
    if (this.sessionRepository) {
      await this.sessionRepository.revokeAllForUser(
        user.id,
        now,
        input.currentSessionId,
      );
    }
    if (this.refreshTokenRepository) {
      await this.refreshTokenRepository.revokeAllForUser(
        user.id,
        now,
        input.currentSessionId,
      );
    }
  }
}
