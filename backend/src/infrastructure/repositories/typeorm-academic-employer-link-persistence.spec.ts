import { describe, expect, it, vi } from 'vitest';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { TypeOrmAcademicEmployerLinkPersistence } from './typeorm-academic-employer-link-persistence';

function createAdapter(recipientEmail?: string) {
  const queryBuilder = {
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const manager = {
    createQueryBuilder: vi.fn().mockReturnValue(queryBuilder),
    create: vi.fn().mockImplementation((type, value) => ({ ...value, __entityType: type })),
    save: vi.fn().mockImplementation(async (_type, value) => value),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(manager)),
  };
  const config = { get: vi.fn().mockResolvedValue('https://portal.example.test,https://second.example.test') };
  const persistence = new TypeOrmAcademicEmployerLinkPersistence(dataSource as never, config as never);
  return { persistence, dataSource, manager, queryBuilder, config, recipientEmail };
}

const renewal = (recipientEmail?: string) => ({
  internshipId: 'internship-1',
  tokenHash: 'a'.repeat(64),
  plainToken: 'plain-token',
  createdAt: new Date('2026-11-12T10:00:00.000Z'),
  expiresAt: new Date('2026-11-27T10:00:00.000Z'),
  recipientEmail,
});

describe('TypeOrmAcademicEmployerLinkPersistence', () => {
  it('invalidates old tokens, saves the new token, then loads config and queues the existing email', async () => {
    const { persistence, dataSource, manager, queryBuilder, config } = createAdapter();
    const input = renewal('hr@example.test');

    await persistence.saveRenewal(input);

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(queryBuilder.update).toHaveBeenCalledWith(EmployerTokenEntity);
    expect(queryBuilder.set).toHaveBeenCalledWith({
      isUsed: true,
      usedAt: input.createdAt,
      consumedAt: input.createdAt,
    });
    expect(queryBuilder.where).toHaveBeenCalledWith('internship_id = :id AND is_used = false', { id: 'internship-1' });
    expect(manager.create).toHaveBeenCalledWith(
      EmployerTokenEntity,
      expect.objectContaining({
        tokenHash: input.tokenHash,
        internshipId: input.internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt: input.expiresAt,
        isUsed: false,
        usedAt: null,
      }),
    );
    expect(config.get).toHaveBeenCalledWith('FRONTEND_URLS', 'http://localhost:5183');
    expect(config.get.mock.invocationCallOrder[0]).toBeGreaterThan(manager.save.mock.invocationCallOrder[0]);
    expect(manager.create).toHaveBeenCalledWith(
      NotificationOutboxEntity,
      expect.objectContaining({
        recipientEmail: 'hr@example.test',
        subject: 'Stajyer Değerlendirme Formu (Yeniden Gönderildi)',
        body: '<p>Sayın yetkili, stajyer değerlendirme bağlantınız: <a href="https://portal.example.test/employer/evaluate/plain-token">https://portal.example.test/employer/evaluate/plain-token</a></p>',
        status: 'PENDING',
        retryCount: 0,
      }),
    );
    expect(manager.save.mock.calls.map(([value]) => value.__entityType)).toEqual([
      EmployerTokenEntity,
      NotificationOutboxEntity,
    ]);
  });

  it('still persists token renewal and resolves configured URL when there is no email recipient', async () => {
    const { persistence, manager, config } = createAdapter();

    await persistence.saveRenewal(renewal(undefined));

    expect(manager.save).toHaveBeenCalledOnce();
    expect(manager.save).toHaveBeenCalledWith(expect.anything());
    expect(manager.create).not.toHaveBeenCalledWith(NotificationOutboxEntity, expect.anything());
    expect(config.get).toHaveBeenCalledOnce();
  });
});
