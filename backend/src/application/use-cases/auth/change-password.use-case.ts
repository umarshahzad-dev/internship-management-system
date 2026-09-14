import { Injectable } from '@nestjs/common';
import { Password } from '../../../domain/value-objects/password.vo';
import { IUserRepository } from '../../ports/user.repository.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { DomainException } from '../../../common/exceptions/domain.exception';

export interface ChangePasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

@Injectable()
export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async execute(input: ChangePasswordInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new DomainException('USER_NOT_FOUND', 'Kullanıcı bulunamadı', 404);
    }

    const isValid = await this.passwordHasher.verify(
      input.currentPassword,
      user.passwordHash,
    );
    if (!isValid) {
      throw new DomainException(
        'INVALID_CURRENT_PASSWORD',
        'Mevcut şifre hatalı',
        400,
      );
    }

    let validPassword: Password;
    try {
      validPassword = new Password(input.newPassword);
    } catch (err: unknown) {
      throw new DomainException(
        'INVALID_PASSWORD',
        err instanceof Error ? err.message : 'Yeni şifre kurallara uygun değil',
        400,
      );
    }

    const newHash = await this.passwordHasher.hash(validPassword.toValue());
    user.updatePasswordHash(newHash);
    user.clearMustChangePassword();
    await this.userRepository.update(user);
  }
}
