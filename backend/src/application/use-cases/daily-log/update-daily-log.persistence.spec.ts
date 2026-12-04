import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { DailyLogRepository } from '../../../infrastructure/repositories/daily-log.repository';
import { UpdateDailyLogUseCase } from './update-daily-log.use-case';

describe('UpdateDailyLogUseCase persistence mapping', () => {
  it('preserves existing revision and attachment fields in the update payload', async () => {
    const createdAt = new Date('2026-05-01T10:00:00.000Z');
    const updatedAt = new Date('2026-05-02T10:00:00.000Z');
    const now = new Date('2026-05-03T10:00:00.000Z');
    const persistedLog = {
      id: 'log-1',
      internshipId: 'internship-1',
      logDate: new Date('2026-05-02T00:00:00.000Z'),
      content: 'Existing log content',
      department: 'Mechanical engineering',
      attachmentStorageKey: 'daily-logs/log-1.pdf',
      revisionFlagged: true,
      revisionNote: 'Please add more detail',
      revisionRequested: true,
      createdAt,
      updatedAt,
      internship: null as never,
    };
    const typeormRepository = {
      findOne: vi
        .fn()
        .mockResolvedValueOnce(persistedLog)
        .mockResolvedValueOnce({
          ...persistedLog,
          content: 'Updated log content',
          updatedAt: now,
        }),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      find: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };
    const dailyLogRepository = new DailyLogRepository(typeormRepository as never);
    const internship = new Internship(
      'internship-1',
      'department-1',
      'student-1',
      'company-1',
      InternshipStatus.ONGOING,
      new Date('2026-05-01T00:00:00.000Z'),
      new Date('2026-05-31T00:00:00.000Z'),
      {},
      false,
      null,
      null,
      createdAt,
      updatedAt,
    );
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const useCase = new UpdateDailyLogUseCase(
      dailyLogRepository,
      internshipRepository as never,
      dateProvider as never,
    );

    const result = await useCase.execute({
      logId: 'log-1',
      content: 'Updated log content',
      currentUserId: 'student-1',
    });

    expect(typeormRepository.update).toHaveBeenCalledWith(
      { id: 'log-1' },
      expect.objectContaining({
        content: 'Updated log content',
        updatedAt: now,
        revisionRequested: true,
        department: 'Mechanical engineering',
        attachmentStorageKey: 'daily-logs/log-1.pdf',
        revisionFlagged: true,
        revisionNote: 'Please add more detail',
      }),
    );
    expect(result).toEqual({
      id: 'log-1',
      internshipId: 'internship-1',
      logDate: '2026-05-02',
      content: 'Updated log content',
      updatedAt: now.toISOString(),
    });
  });
});
