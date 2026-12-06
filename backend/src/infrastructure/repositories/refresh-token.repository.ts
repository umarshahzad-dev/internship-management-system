import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { RefreshToken } from '../../domain/entities/refresh-token.entity';
import { Session } from '../../domain/entities/session.entity';
import {
  IRefreshTokenRepository,
  RefreshTokenRotationContext,
} from '../../application/ports/refresh-token.repository.port';
import { RefreshTokenEntity } from '../database/entities/refresh-token.entity';
import { SessionEntity } from '../database/entities/session.entity';
import { RefreshTokenMapper } from '../mappers/refresh-token.mapper';
import { SessionMapper } from '../mappers/session.mapper';

@Injectable()
export class RefreshTokenRepository extends IRefreshTokenRepository {
  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokenRepository: Repository<RefreshTokenEntity>,
  ) {
    super();
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const entity = await this.refreshTokenRepository.findOne({
      where: { tokenHash },
    });
    return entity ? RefreshTokenMapper.toDomain(entity) : null;
  }

  async create(token: RefreshToken): Promise<RefreshToken> {
    const entity = RefreshTokenMapper.toPersistence(token);
    const saved = await this.refreshTokenRepository.save(entity);
    return RefreshTokenMapper.toDomain(saved);
  }

  async update(token: RefreshToken): Promise<RefreshToken> {
    const entity = RefreshTokenMapper.toPersistence(token);
    await this.refreshTokenRepository.update({ id: token.id }, entity);
    const updated = await this.refreshTokenRepository.findOne({
      where: { id: token.id },
    });
    return updated ? RefreshTokenMapper.toDomain(updated) : token;
  }

  async revokeAllForUser(
    userId: string,
    revokedAt: Date,
    exceptSessionId?: string,
  ): Promise<void> {
    await this.refreshTokenRepository.update(
      exceptSessionId
        ? { userId, revokedAt: IsNull(), sessionId: Not(exceptSessionId) }
        : { userId, revokedAt: IsNull() },
      { revokedAt },
    );
  }

  async deleteExpired(now: Date): Promise<void> {
    await this.refreshTokenRepository
      .createQueryBuilder()
      .delete()
      .where('expires_at < :now', { now })
      .execute();
  }

  async withLockedToken<T>(
    tokenHash: string,
    work: (ctx: RefreshTokenRotationContext) => Promise<T>,
  ): Promise<T> {
    return this.refreshTokenRepository.manager.transaction(async (manager) => {
      const tokenRepo = manager.getRepository(RefreshTokenEntity);
      const sessionRepo = manager.getRepository(SessionEntity);
      const entity = await tokenRepo.findOne({
        where: { tokenHash },
        lock: { mode: 'pessimistic_write' },
      });

      const ctx: RefreshTokenRotationContext = {
        existingToken: entity ? RefreshTokenMapper.toDomain(entity) : null,
        revokeSession: async (sessionId: string, revokedAt: Date) => {
          await sessionRepo.update({ id: sessionId }, { revokedAt });
        },
        revokeAllSessionsForUser: async (userId: string, revokedAt: Date) => {
          await sessionRepo.update(
            { userId, revokedAt: IsNull() },
            { revokedAt },
          );
        },
        revokeAllRefreshTokensForUser: async (
          userId: string,
          revokedAt: Date,
        ) => {
          await tokenRepo.update(
            { userId, revokedAt: IsNull() },
            { revokedAt },
          );
        },
        updateRefreshToken: async (token: RefreshToken) => {
          const mapped = RefreshTokenMapper.toPersistence(token);
          await tokenRepo.update({ id: token.id }, mapped);
          const updated = await tokenRepo.findOne({ where: { id: token.id } });
          return updated ? RefreshTokenMapper.toDomain(updated) : token;
        },
        createSession: async (session: Session) => {
          const saved = await sessionRepo.save(
            SessionMapper.toPersistence(session),
          );
          return SessionMapper.toDomain(saved);
        },
        createRefreshToken: async (token: RefreshToken) => {
          const saved = await tokenRepo.save(
            RefreshTokenMapper.toPersistence(token),
          );
          return RefreshTokenMapper.toDomain(saved);
        },
      };

      return work(ctx);
    });
  }
}
