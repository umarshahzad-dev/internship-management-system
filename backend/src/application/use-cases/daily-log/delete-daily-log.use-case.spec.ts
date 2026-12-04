import { describe, expect, it, vi } from 'vitest';
import { DailyLog } from '../../../domain/entities/daily-log.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { DeleteDailyLogUseCase } from './delete-daily-log.use-case';

const now = new Date('2026-06-10T10:00:00.000Z');

describe('DeleteDailyLogUseCase', () => {
  it('deletes an owned ongoing log and tolerates attachment cleanup errors', async () => {
    const log = new DailyLog(
      'log-1',
      'internship-1',
      new Date('2026-06-09T00:00:00.000Z'),
      'Work done',
      now,
      now,
      false,
      null,
      'daily-logs/file.pdf',
    );
    const dailyLogs = {
      findById: vi.fn().mockResolvedValue(log),
      isInLogbookRevision: vi.fn().mockResolvedValue(false),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const internships = {
      findById: vi.fn().mockResolvedValue({
        id: 'internship-1',
        studentId: 'student-1',
        status: InternshipStatus.ONGOING,
      }),
    };
    const fileStorage = {
      delete: vi.fn().mockRejectedValue(new Error('storage offline')),
    };

    await new DeleteDailyLogUseCase(
      dailyLogs as never,
      internships as never,
      fileStorage as never,
    ).execute({ logId: 'log-1', currentUserId: 'student-1' });

    expect(fileStorage.delete).toHaveBeenCalledWith('daily-logs/file.pdf');
    expect(dailyLogs.delete).toHaveBeenCalledWith('log-1');
  });

  it('blocks deletion during logbook revision or for non-owners', async () => {
    const log = new DailyLog(
      'log-1',
      'internship-1',
      new Date('2026-06-09T00:00:00.000Z'),
      'Work done',
      now,
      now,
    );
    const dailyLogs = {
      findById: vi.fn().mockResolvedValue(log),
      isInLogbookRevision: vi.fn().mockResolvedValue(true),
      delete: vi.fn(),
    };
    const internships = {
      findById: vi.fn().mockResolvedValue({
        id: 'internship-1',
        studentId: 'student-1',
        status: InternshipStatus.ONGOING,
      }),
    };
    const fileStorage = { delete: vi.fn() };
    const useCase = new DeleteDailyLogUseCase(
      dailyLogs as never,
      internships as never,
      fileStorage as never,
    );

    await expect(
      useCase.execute({ logId: 'log-1', currentUserId: 'student-2' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      useCase.execute({ logId: 'log-1', currentUserId: 'student-1' }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });
    expect(dailyLogs.delete).not.toHaveBeenCalled();
  });
});
