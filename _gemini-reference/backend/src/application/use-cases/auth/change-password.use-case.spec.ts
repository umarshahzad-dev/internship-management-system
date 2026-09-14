import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ChangePasswordUseCase } from './change-password.use-case';
import { IUserRepository } from '../../ports/user.repository.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { User } from '../../../domain/entities/user.entity';
import { Email } from '../../../domain/value-objects/email.vo';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { DomainException } from '../../../common/exceptions/domain.exception';

describe('ChangePasswordUseCase', () => {
  let useCase: ChangePasswordUseCase;
  let mockUserRepo: Partial<IUserRepository>;
  let mockHasher: Partial<IPasswordHasher>;

  const fakeUser = new User(
    'u-1',
    null,
    new Email('test@ktun.edu.tr'),
    'hashed_old_pwd',
    new Role(UserRole.ADMIN),
    'Ahmet',
    'Yılmaz',
    null,
    null,
    true,
    null,
    new Date(),
    new Date(),
    true, // mustChangePassword
  );

  beforeEach(() => {
    mockUserRepo = {
      findById: vi.fn().mockResolvedValue(fakeUser),
      update: vi.fn().mockResolvedValue(undefined),
    };
    mockHasher = {
      verify: vi.fn(),
      hash: vi.fn().mockResolvedValue('hashed_new_pwd'),
    };
    useCase = new ChangePasswordUseCase(
      mockUserRepo as IUserRepository,
      mockHasher as IPasswordHasher,
    );
  });

  it('fails if current password is wrong', async () => {
    (mockHasher.verify as any).mockResolvedValue(false);

    await expect(
      useCase.execute({
        userId: 'u-1',
        currentPassword: 'WrongPassword1!',
        newPassword: 'ValidPassword123!',
      }),
    ).rejects.toThrow(DomainException);
  });

  it('fails if new password is too weak', async () => {
    (mockHasher.verify as any).mockResolvedValue(true);

    await expect(
      useCase.execute({
        userId: 'u-1',
        currentPassword: 'CorrectPassword1!',
        newPassword: 'short',
      }),
    ).rejects.toThrow(DomainException);
  });

  it('successfully updates password and clears mustChangePassword', async () => {
    (mockHasher.verify as any).mockResolvedValue(true);

    await useCase.execute({
      userId: 'u-1',
      currentPassword: 'CorrectPassword1!',
      newPassword: 'NewValidPassword123!',
    });

    expect(fakeUser.mustChangePassword).toBe(false);
    expect(mockUserRepo.update).toHaveBeenCalledWith(fakeUser);
  });
});
