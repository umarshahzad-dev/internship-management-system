import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PasswordResetRequestUseCase } from './password-reset-request.use-case';

describe('PasswordResetRequestUseCase', () => {
  let useCase: PasswordResetRequestUseCase;
  let userRepository: any;
  let passwordResetTokenRepository: any;
  let emailSender: any;
  let dateProvider: any;
  let config: any;
  let applicationLogger: any;

  beforeEach(() => {
    userRepository = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    passwordResetTokenRepository = {
      findByTokenHash: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteExpired: vi.fn(),
    };
    emailSender = { send: vi.fn().mockResolvedValue(undefined) };
    dateProvider = { now: vi.fn().mockReturnValue(new Date()) };
    config = {
      get: vi.fn((key, defaultValue) => Promise.resolve(defaultValue)),
      getOrThrow: vi.fn(),
    };
    applicationLogger = { error: vi.fn(), warn: vi.fn(), log: vi.fn() };

    useCase = new PasswordResetRequestUseCase(
      userRepository,
      passwordResetTokenRepository,
      emailSender,
      dateProvider,
      config,
      applicationLogger,
    );
  });

  it('should not throw when user not found', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    await expect(
      useCase.execute({ email: 'unknown@example.com' }),
    ).resolves.toBeUndefined();
    expect(passwordResetTokenRepository.create).not.toHaveBeenCalled();
  });

  it('should create token and send email when user exists', async () => {
    userRepository.findByEmail.mockResolvedValue({
      id: 'user1',
      email: { toValue: () => 'student@example.com' },
    });
    passwordResetTokenRepository.create.mockResolvedValue({});
    await useCase.execute({ email: 'student@example.com' });

    expect(passwordResetTokenRepository.create).toHaveBeenCalled();
    expect(emailSender.send).toHaveBeenCalled();
  });

  it('logs password-reset email delivery failures without throwing', async () => {
    userRepository.findByEmail.mockResolvedValue({
      id: 'user1',
      email: { toValue: () => 'student@example.com' },
    });
    passwordResetTokenRepository.create.mockResolvedValue({});
    emailSender.send.mockRejectedValue(new Error('smtp unavailable'));

    await expect(
      useCase.execute({ email: 'student@example.com' }),
    ).resolves.toBeUndefined();

    expect(applicationLogger.error).toHaveBeenCalledWith(
      'PasswordResetRequestUseCase',
      'Failed to send password reset email to student@example.com',
      expect.stringContaining('smtp unavailable'),
    );
  });
});
