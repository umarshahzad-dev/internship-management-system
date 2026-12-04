import { MODULE_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { IDepartmentNameReader } from '../../application/ports/department-name-reader.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IJwtService } from '../../application/ports/jwt.service.port';
import { IPasswordHasher } from '../../application/ports/password-hasher.port';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IEmailSender } from '../../application/ports/email-sender.port';
import { IPasswordResetTokenRepository } from '../../application/ports/password-reset-token.repository.port';
import { IRefreshTokenRepository } from '../../application/ports/refresh-token.repository.port';
import { ISessionRepository } from '../../application/ports/session.repository.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../application/ports/user-security-state.repository.port';
import { GetMeUseCase } from '../../application/use-cases/auth/get-me.use-case';
import { LoginUseCase } from '../../application/use-cases/auth/login.use-case';
import { LogoutUseCase } from '../../application/use-cases/auth/logout.use-case';
import { RefreshTokenUseCase } from '../../application/use-cases/auth/refresh-token.use-case';
import { ChangePasswordUseCase } from '../../application/use-cases/auth/change-password.use-case';
import { PasswordResetConfirmUseCase } from '../../application/use-cases/auth/password-reset-confirm.use-case';
import { PasswordResetRequestUseCase } from '../../application/use-cases/auth/password-reset-request.use-case';
import { AuthModule } from './auth.module';

describe('AuthModule application wiring', () => {
  const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AuthModule) as Array<{
    provide?: unknown;
    inject?: unknown[];
    useFactory?: (...dependencies: unknown[]) => unknown;
  }>;

  it('resolves GetMe from its existing repository and department-name ports', async () => {
    const binding = providers.find((provider) => provider.provide === GetMeUseCase);
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: IUserRepository, useValue: {} },
        { provide: IDepartmentNameReader, useValue: {} },
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual([IUserRepository, IDepartmentNameReader]);
    expect(testingModule.get(GetMeUseCase)).toBeInstanceOf(GetMeUseCase);

    await testingModule.close();
  });

  it('resolves Login from its existing authentication ports through Nest DI', async () => {
    const binding = providers.find((provider) => provider.provide === LoginUseCase);
    const dependencies = [
      IUserRepository,
      IUserSecurityStateRepository,
      IPasswordHasher,
      ITokenGenerator,
      IJwtService,
      ISessionRepository,
      IRefreshTokenRepository,
      IDateProvider,
      IConfigProvider,
    ];
    const testingModule = await Test.createTestingModule({
      providers: [
        ...dependencies.map((dependency) => ({ provide: dependency, useValue: {} })),
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual(dependencies);
    expect(testingModule.get(LoginUseCase)).toBeInstanceOf(LoginUseCase);

    await testingModule.close();
  });

  it('resolves Logout from its existing session, refresh-token, and date ports', async () => {
    const binding = providers.find((provider) => provider.provide === LogoutUseCase);
    const dependencies = [ISessionRepository, IRefreshTokenRepository, IDateProvider];
    const testingModule = await Test.createTestingModule({
      providers: [
        ...dependencies.map((dependency) => ({ provide: dependency, useValue: {} })),
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual(dependencies);
    expect(testingModule.get(LogoutUseCase)).toBeInstanceOf(LogoutUseCase);

    await testingModule.close();
  });

  it('resolves RefreshToken from its existing authentication ports through Nest DI', async () => {
    const binding = providers.find((provider) => provider.provide === RefreshTokenUseCase);
    const dependencies = [
      IRefreshTokenRepository,
      IUserRepository,
      ISessionRepository,
      ITokenGenerator,
      IJwtService,
      IDateProvider,
      IConfigProvider,
    ];
    const testingModule = await Test.createTestingModule({
      providers: [
        ...dependencies.map((dependency) => ({ provide: dependency, useValue: {} })),
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual(dependencies);
    expect(testingModule.get(RefreshTokenUseCase)).toBeInstanceOf(RefreshTokenUseCase);

    await testingModule.close();
  });

  it('resolves ChangePassword from its user, password-hasher, session, refresh-token, and date ports', async () => {
    const binding = providers.find((provider) => provider.provide === ChangePasswordUseCase);
    const dependencies = [
      IUserRepository,
      IPasswordHasher,
      ISessionRepository,
      IRefreshTokenRepository,
      IDateProvider,
    ];
    const testingModule = await Test.createTestingModule({
      providers: [
        ...dependencies.map((dependency) => ({ provide: dependency, useValue: {} })),
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual(dependencies);
    expect(testingModule.get(ChangePasswordUseCase)).toBeInstanceOf(ChangePasswordUseCase);

    await testingModule.close();
  });

  it('resolves PasswordResetConfirm from its existing token, user, hash, session, refresh, and date ports', async () => {
    const binding = providers.find((provider) => provider.provide === PasswordResetConfirmUseCase);
    const dependencies = [
      IPasswordResetTokenRepository,
      IUserRepository,
      IPasswordHasher,
      ISessionRepository,
      IRefreshTokenRepository,
      IDateProvider,
    ];
    const testingModule = await Test.createTestingModule({
      providers: [
        ...dependencies.map((dependency) => ({ provide: dependency, useValue: {} })),
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual(dependencies);
    expect(testingModule.get(PasswordResetConfirmUseCase)).toBeInstanceOf(PasswordResetConfirmUseCase);

    await testingModule.close();
  });

  it('resolves PasswordResetRequest from its existing ports and application logger', async () => {
    const binding = providers.find((provider) => provider.provide === PasswordResetRequestUseCase);
    const dependencies = [
      IUserRepository,
      IPasswordResetTokenRepository,
      IEmailSender,
      IDateProvider,
      IConfigProvider,
      IApplicationLogger,
    ];
    const testingModule = await Test.createTestingModule({
      providers: [
        ...dependencies.map((dependency) => ({ provide: dependency, useValue: {} })),
        binding as never,
      ],
    }).compile();

    expect(binding?.inject).toEqual(dependencies);
    expect(testingModule.get(PasswordResetRequestUseCase)).toBeInstanceOf(PasswordResetRequestUseCase);

    await testingModule.close();
  });
});
