import { RefreshToken } from '../../domain/entities/refresh-token.entity';
import { Session } from '../../domain/entities/session.entity';

export interface RefreshTokenRotationContext {
  existingToken: RefreshToken | null;
  revokeSession(sessionId: string, revokedAt: Date): Promise<void>;
  revokeAllSessionsForUser(userId: string, revokedAt: Date): Promise<void>;
  revokeAllRefreshTokensForUser(userId: string, revokedAt: Date): Promise<void>;
  updateRefreshToken(token: RefreshToken): Promise<RefreshToken>;
  createSession(session: Session): Promise<Session>;
  createRefreshToken(token: RefreshToken): Promise<RefreshToken>;
}

export abstract class IRefreshTokenRepository {
  abstract findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  abstract create(token: RefreshToken): Promise<RefreshToken>;
  abstract update(token: RefreshToken): Promise<RefreshToken>;
  abstract revokeAllForUser(
    userId: string,
    revokedAt: Date,
    exceptSessionId?: string,
  ): Promise<void>;
  abstract deleteExpired(now: Date): Promise<void>;
  withLockedToken?<T>(
    tokenHash: string,
    work: (ctx: RefreshTokenRotationContext) => Promise<T>,
  ): Promise<T>;
}
