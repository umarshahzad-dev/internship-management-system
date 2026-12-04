import { afterEach, describe, expect, it, vi } from 'vitest';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { INotificationOutboxWriter } from '../../ports/notification-outbox-writer.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../ports/user-security-state.repository.port';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { CreateUserUseCase } from './create-user.use-case';

describe('CreateUserUseCase', () => {
  afterEach(() => vi.restoreAllMocks());

  function createHarness(outboxError?: Error) {
    const userRepository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn(async (user) => user),
    };
    const securityStateRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const passwordHasher = { hash: vi.fn().mockResolvedValue('password-hash') };
    const dateProvider = { now: vi.fn(() => new Date('2026-11-11T09:00:00.000Z')) };
    const outboxWriter = {
      savePending: outboxError
        ? vi.fn().mockRejectedValue(outboxError)
        : vi.fn().mockResolvedValue(undefined),
    };
    const logger = { warn: vi.fn(), log: vi.fn(), error: vi.fn() };
    const useCase = new CreateUserUseCase(
      userRepository as unknown as IUserRepository,
      securityStateRepository as unknown as IUserSecurityStateRepository,
      passwordHasher as unknown as IPasswordHasher,
      dateProvider as IDateProvider,
      outboxWriter as INotificationOutboxWriter,
      logger as IApplicationLogger,
    );

    return { useCase, userRepository, securityStateRepository, passwordHasher, outboxWriter, logger };
  }

  it('queues the generated temporary password after creating the user and security state', async () => {
    const { useCase, userRepository, securityStateRepository, passwordHasher, outboxWriter, logger } = createHarness();

    const result = await useCase.execute({
      email: 'ada@example.edu',
      role: UserRole.ADMIN,
      firstName: 'Ada',
      lastName: 'Lovelace',
    });

    const queuedMessage = outboxWriter.savePending.mock.calls[0][0];
    const generatedPassword = passwordHasher.hash.mock.calls[0][0];

    expect(result.email).toBe('ada@example.edu');
    expect(queuedMessage).toEqual({
      recipientEmail: 'ada@example.edu',
      subject: 'KTÜN IMAS - Hesabınız Oluşturuldu',
      body: `<p>Sayın Ada Lovelace,</p><p>KTÜN IMAS sistemine kaydınız oluşturulmuştur.</p><p><strong>E-posta:</strong> ada@example.edu<br/><strong>Geçici Şifre:</strong> ${generatedPassword}</p><p>İlk girişten sonra şifrenizi değiştirmeniz istenecektir.</p>`,
    });
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.log).not.toHaveBeenCalled();
    expect(userRepository.create.mock.invocationCallOrder[0]).toBeLessThan(
      securityStateRepository.create.mock.invocationCallOrder[0],
    );
    expect(securityStateRepository.create.mock.invocationCallOrder[0]).toBeLessThan(
      outboxWriter.savePending.mock.invocationCallOrder[0],
    );
  });

  it('does not queue an email when a password was supplied', async () => {
    const { useCase, outboxWriter } = createHarness();

    await useCase.execute({
      email: 'ada@example.edu',
      password: 'ProvidedPass123',
      role: UserRole.ADMIN,
      firstName: 'Ada',
      lastName: 'Lovelace',
    });

    expect(outboxWriter.savePending).not.toHaveBeenCalled();
  });

  it('propagates queue failures after the user and security state have been written', async () => {
    const outboxError = new Error('outbox unavailable');
    const { useCase, userRepository, securityStateRepository } = createHarness(outboxError);

    await expect(
      useCase.execute({
        email: 'ada@example.edu',
        role: UserRole.ADMIN,
        firstName: 'Ada',
        lastName: 'Lovelace',
      }),
    ).rejects.toBe(outboxError);

    expect(userRepository.create).toHaveBeenCalledOnce();
    expect(securityStateRepository.create).toHaveBeenCalledOnce();
  });

  it('escapes HTML special characters in user fields within onboarding emails and never logs secrets', async () => {
    const { useCase, outboxWriter, passwordHasher, logger } = createHarness();

    await useCase.execute({
      email: 'ada@example.edu',
      role: UserRole.ADMIN,
      firstName: '<script>Ada</script>',
      lastName: 'O"Connor&Co',
    });

    const queued = outboxWriter.savePending.mock.calls[0][0];
    const generatedPassword = passwordHasher.hash.mock.calls[0][0];
    expect(queued.body).toContain('&lt;script&gt;Ada&lt;/script&gt; O&quot;Connor&amp;Co');
    expect(queued.body).not.toContain('<script>');
    expect(JSON.stringify(logger.warn.mock.calls)).not.toContain(generatedPassword);
    expect(JSON.stringify(logger.log.mock.calls)).not.toContain(generatedPassword);
  });
});
