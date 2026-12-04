import { randomUUID } from 'crypto';
import { RefreshToken } from '../../../domain/entities/refresh-token.entity';
import { Session } from '../../../domain/entities/session.entity';
import {
  IRefreshTokenRepository,
  RefreshTokenRotationContext,
} from '../../ports/refresh-token.repository.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { ISessionRepository } from '../../ports/session.repository.port';
import { ITokenGenerator } from '../../ports/token-generator.port';
import { IJwtService } from '../../ports/jwt.service.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { hashAuthToken } from './hash-auth-token';

export interface RefreshTokenInput {
  refreshToken: string;
}

export interface RefreshTokenResult {
  accessToken: string;
  refreshToken: string;
}

export class RefreshTokenUseCase {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly userRepository: IUserRepository,
    private readonly sessionRepository: ISessionRepository,
    private readonly tokenGenerator: ITokenGenerator,
    private readonly jwtService: IJwtService,
    private readonly dateProvider: IDateProvider,
    private readonly config: IConfigProvider,
  ) {}

  async execute(input: RefreshTokenInput): Promise<RefreshTokenResult> {
    const tokenHash = hashAuthToken(input.refreshToken);
    const run = async (
      ctx: RefreshTokenRotationContext,
    ): Promise<
      | { status: 'ok'; result: RefreshTokenResult }
      | { status: 'not_found' }
      | { status: 'reuse' }
    > => {
      const existingToken = ctx.existingToken;
      if (!existingToken) {
        return { status: 'not_found' };
      }

      const now = this.dateProvider.now();

      if (
        existingToken.isRotated() ||
        existingToken.isRevoked() ||
        existingToken.isExpired(now)
      ) {
        await ctx.revokeAllRefreshTokensForUser(existingToken.userId, now);
        await ctx.revokeAllSessionsForUser(existingToken.userId, now);
        return { status: 'reuse' };
      }

      const user = await this.userRepository.findById(existingToken.userId);
      if (!user || !user.isActive) {
        throw new DomainException(
          'UNAUTHENTICATED',
          'User not found or inactive',
        );
      }

      await ctx.revokeSession(existingToken.sessionId, now);
      existingToken.markRotated(now);
      await ctx.updateRefreshToken(existingToken);

      const csrfToken = this.tokenGenerator.generateCsrfToken();
      const sessionId = randomUUID();
      const absoluteTimeoutSeconds = await this.config.get<number>(
        'auth.session_absolute_seconds',
        24 * 60 * 60,
      );
      const sessionExpiresAt = new Date(
        now.getTime() + absoluteTimeoutSeconds * 1000,
      );
      const session = new Session(
        sessionId,
        user.id,
        csrfToken,
        sessionExpiresAt,
        now,
        null,
        now,
      );
      await ctx.createSession(session);

      const accessToken = await this.jwtService.signAccessToken({
        sub: user.id,
        sessionId: session.id,
        departmentId: user.departmentId,
        role: user.role.getValue(),
      });

      const refreshTokenPlain = this.tokenGenerator.generateRandomToken(32);
      const refreshTokenHash = hashAuthToken(refreshTokenPlain);
      const refreshTokenLifetimeSeconds = await this.config.get<number>(
        'auth.refresh_token_lifetime_seconds',
        7 * 24 * 60 * 60,
      );
      const refreshTokenExpiresAt = new Date(
        now.getTime() + refreshTokenLifetimeSeconds * 1000,
      );
      const refreshToken = new RefreshToken(
        randomUUID(),
        user.id,
        session.id,
        refreshTokenHash,
        refreshTokenExpiresAt,
        null,
        null,
        now,
      );
      await ctx.createRefreshToken(refreshToken);

      return {
        status: 'ok',
        result: {
          accessToken,
          refreshToken: refreshTokenPlain,
        },
      };
    };

    const outcome = this.refreshTokenRepository.withLockedToken
      ? await this.refreshTokenRepository.withLockedToken(tokenHash, run)
      : await run({
          existingToken:
            await this.refreshTokenRepository.findByTokenHash(tokenHash),
          revokeSession: (sessionId, revokedAt) =>
            this.sessionRepository.revoke(sessionId, revokedAt),
          revokeAllSessionsForUser: (userId, revokedAt) =>
            this.sessionRepository.revokeAllForUser(userId, revokedAt),
          revokeAllRefreshTokensForUser: (userId, revokedAt) =>
            this.refreshTokenRepository.revokeAllForUser(userId, revokedAt),
          updateRefreshToken: (token) =>
            this.refreshTokenRepository.update(token),
          createSession: (session) => this.sessionRepository.create(session),
          createRefreshToken: (token) =>
            this.refreshTokenRepository.create(token),
        });

    if (outcome.status === 'not_found') {
      throw new DomainException(
        'TOKEN_REUSE_DETECTED',
        'Invalid refresh token',
      );
    }
    if (outcome.status === 'reuse') {
      throw new DomainException(
        'TOKEN_REUSE_DETECTED',
        'Refresh token reuse detected',
      );
    }
    return outcome.result;
  }
}
