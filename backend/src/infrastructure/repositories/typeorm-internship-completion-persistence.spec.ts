import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../domain/entities/internship.entity';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { InternshipCompletionPersistenceInput } from '../../application/ports/internship-completion-persistence.port';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';
import { TypeOrmInternshipCompletionPersistence } from './typeorm-internship-completion-persistence';

describe('TypeOrmInternshipCompletionPersistence', () => {
  function createInput(
    overrides: Partial<InternshipCompletionPersistenceInput> = {},
  ): InternshipCompletionPersistenceInput {
    return {
      internship: new Internship(
        'internship-1',
        'department-1',
        'student-1',
        'company-1',
        InternshipStatus.PENDING_EVALUATION,
        new Date('2026-07-01T00:00:00Z'),
        new Date('2026-07-31T00:00:00Z'),
        {},
        false,
        null,
        null,
        new Date('2026-06-01T00:00:00Z'),
        new Date('2026-06-01T00:00:00Z'),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        false,
        null,
        null,
        null,
        null,
      ),
      previousStatus: InternshipStatus.ONGOING,
      currentUserId: 'student-1',
      now: new Date('2026-08-01T10:00:00Z'),
      tokenHash: 'a'.repeat(64),
      expiresAt: new Date('2026-08-16T10:00:00Z'),
      supervisorEmail: null,
      companyContactEmail: 'contact@company.test',
      evaluationLink: 'https://frontend.test/employer/evaluate/plain-token',
      ...overrides,
    };
  }

  function createPersistence() {
    const events: string[] = [];
    const updates: unknown[][] = [];
    const saves: Array<{ target: unknown; entity: Record<string, unknown> }> = [];
    const manager = {
      update: vi.fn().mockImplementation(async (...args: unknown[]) => {
        events.push('invalidate-tokens');
        updates.push(args);
        return { affected: 1 };
      }),
      create: vi.fn().mockImplementation((_target, data) => ({ ...data })),
      save: vi.fn().mockImplementation(async (target, entity) => {
        events.push((target as { name: string }).name);
        saves.push({ target, entity });
        return entity;
      }),
    };
    const dataSource = {
      transaction: vi.fn().mockImplementation(async (work) => work(manager)),
    };
    return {
      persistence: new TypeOrmInternshipCompletionPersistence(dataSource as any),
      dataSource,
      manager,
      events,
      updates,
      saves,
    };
  }

  it('keeps the existing transactional write order and persisted values', async () => {
    const warning = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const { persistence, dataSource, updates, events, saves } = createPersistence();
    const input = createInput();

    await persistence.persistTransaction(input);

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(updates).toEqual([
      [
        EmployerTokenEntity,
        { internshipId: 'internship-1', isUsed: false },
        {
          isUsed: true,
          usedAt: input.now,
          consumedAt: input.now,
        },
      ],
      [
        DailyLogEntity,
        { internshipId: 'internship-1' },
        {
          revisionFlagged: false,
          revisionRequested: false,
        },
      ],
    ]);
    expect(events).toEqual([
      'invalidate-tokens',
      EmployerTokenEntity.name,
      'invalidate-tokens',
      InternshipEntity.name,
      InternshipStatusHistoryEntity.name,
      NotificationOutboxEntity.name,
    ]);

    const token = saves.find(({ target }) => target === EmployerTokenEntity)?.entity;
    expect(token).toMatchObject({
      tokenHash: input.tokenHash,
      internshipId: 'internship-1',
      tokenType: EmployerTokenType.EVALUATION,
      expiresAt: input.expiresAt,
      isUsed: false,
      usedAt: null,
      consumedAt: null,
      createdAt: input.now,
    });

    const internship = saves.find(({ target }) => target === InternshipEntity)?.entity;
    expect(internship).toMatchObject({
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
    });

    const history = saves.find(
      ({ target }) => target === InternshipStatusHistoryEntity,
    )?.entity;
    expect(history).toMatchObject({
      internshipId: 'internship-1',
      fromStatus: InternshipStatus.ONGOING,
      toStatus: InternshipStatus.PENDING_EVALUATION,
      reason: null,
      changedBy: 'student-1',
      changedAt: input.now,
    });
    expect(history?.id).toEqual(expect.any(String));

    const outbox = saves.find(
      ({ target }) => target === NotificationOutboxEntity,
    )?.entity;
    expect(outbox).toEqual({
      recipientEmail: 'contact@company.test',
      subject: 'Öğrenci Staj Değerlendirme Anketi',
      body: '<p>Öğrencinin staj süreci tamamlanmıştır. Değerlendirme anketini doldurmak için tıklayın: <a href="https://frontend.test/employer/evaluate/plain-token">https://frontend.test/employer/evaluate/plain-token</a></p>',
      status: OutboxStatus.PENDING,
      retryCount: 0,
      lastError: null,
    });
    expect(warning).toHaveBeenCalledWith(
      'Supervisor email missing for internship internship-1. Falling back to company.contactEmail: contact@company.test',
    );
  });

  it('does not enqueue or warn when neither email address is available', async () => {
    const warning = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    warning.mockClear();
    const { persistence, events } = createPersistence();

    await persistence.persistTransaction(
      createInput({ companyContactEmail: undefined }),
    );

    expect(events).toEqual([
      'invalidate-tokens',
      EmployerTokenEntity.name,
      'invalidate-tokens',
      InternshipEntity.name,
      InternshipStatusHistoryEntity.name,
    ]);
    expect(warning).not.toHaveBeenCalled();
  });

  it('prefers the trimmed supervisor address over the company contact address', async () => {
    const warning = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    warning.mockClear();
    const { persistence, saves } = createPersistence();

    await persistence.persistTransaction(
      createInput({ supervisorEmail: 'supervisor@company.test' }),
    );

    const outbox = saves.find(
      ({ target }) => target === NotificationOutboxEntity,
    )?.entity;
    expect(outbox?.recipientEmail).toBe('supervisor@company.test');
    expect(warning).not.toHaveBeenCalled();
  });

  it('propagates a transaction write error unchanged', async () => {
    const writeError = new Error('database write failed');
    const manager = {
      update: vi.fn().mockRejectedValue(writeError),
      create: vi.fn(),
      save: vi.fn(),
    };
    const dataSource = {
      transaction: vi.fn().mockImplementation(async (work) => work(manager)),
    };
    const persistence = new TypeOrmInternshipCompletionPersistence(
      dataSource as any,
    );

    await expect(persistence.persistTransaction(createInput())).rejects.toBe(
      writeError,
    );
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('rejects duplicate concurrent logbook completion inside FOR UPDATE TX', async () => {
    const manager = {
      findOne: vi.fn().mockResolvedValue({
        id: 'internship-1',
        status: InternshipStatus.PENDING_EVALUATION,
      }),
      update: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
    };
    const dataSource = {
      transaction: vi.fn().mockImplementation(async (work) => work(manager)),
    };
    const persistence = new TypeOrmInternshipCompletionPersistence(
      dataSource as any,
    );

    await expect(persistence.persistTransaction(createInput())).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
    });
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });
});
