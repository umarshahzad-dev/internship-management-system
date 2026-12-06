import { describe, expect, it, vi } from 'vitest';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { NotificationOutboxEntity } from '../database/entities/notification-outbox.entity';
import { TypeOrmStudentEmployerLinkPersistence } from './typeorm-student-employer-link-persistence';

function createAdapter() {
  const manager = {
    update: vi.fn().mockResolvedValue(undefined),
    create: vi.fn().mockImplementation((type, value) => ({ ...value, __entityType: type })),
    save: vi.fn().mockImplementation(async (_type, value) => value),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(manager)),
  };
  return { adapter: new TypeOrmStudentEmployerLinkPersistence(dataSource as never), dataSource, manager };
}

const renewal = (overrides: Record<string, unknown> = {}) => ({
  internshipId: 'internship-1',
  tokenHash: 'a'.repeat(64),
  createdAt: new Date('2026-11-12T10:00:00.000Z'),
  expiresAt: new Date('2026-11-27T10:00:00.000Z'),
  recipientEmail: 'company@example.test',
  evaluationLink: 'https://portal.example.test/employer/evaluate/token',
  ...overrides,
});

describe('TypeOrmStudentEmployerLinkPersistence', () => {
  it('invalidates old tokens, saves the replacement, then queues the existing email in one transaction', async () => {
    const { adapter, dataSource, manager } = createAdapter();
    const input = renewal();

    await adapter.saveRenewal(input);

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(manager.update).toHaveBeenCalledWith(
      EmployerTokenEntity,
      { internshipId: 'internship-1', isUsed: false },
      { isUsed: true, usedAt: input.createdAt, consumedAt: input.createdAt },
    );
    expect(manager.create).toHaveBeenCalledWith(
      EmployerTokenEntity,
      expect.objectContaining({
        tokenHash: input.tokenHash,
        internshipId: input.internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt: input.expiresAt,
        isUsed: false,
        usedAt: null,
        consumedAt: null,
        createdAt: input.createdAt,
      }),
    );
    expect(manager.save.mock.calls.map(([type]) => type)).toEqual([
      EmployerTokenEntity,
      NotificationOutboxEntity,
    ]);
    expect(manager.create).toHaveBeenCalledWith(
      NotificationOutboxEntity,
      expect.objectContaining({
        recipientEmail: input.recipientEmail,
        status: 'PENDING',
        retryCount: 0,
        lastError: null,
        body: expect.stringContaining(input.evaluationLink),
      }),
    );
  });

  it('still creates a token without an outbox row when there is no recipient', async () => {
    const { adapter, manager } = createAdapter();

    await adapter.saveRenewal(renewal({ recipientEmail: undefined }));

    expect(manager.save).toHaveBeenCalledOnce();
    expect(manager.save).toHaveBeenCalledWith(EmployerTokenEntity, expect.anything());
    expect(manager.create).not.toHaveBeenCalledWith(NotificationOutboxEntity, expect.anything());
  });
});
