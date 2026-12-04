import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DailyLog } from '../../../domain/entities/daily-log.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { UpdateDailyLogUseCase } from './update-daily-log.use-case';

const existingLog = () => new DailyLog(
  'log-1',
  'internship-1',
  new Date('2026-06-02T00:00:00.000Z'),
  'Existing content',
  new Date('2026-06-02T10:00:00.000Z'),
  new Date('2026-06-02T10:00:00.000Z'),
  true,
  'Software',
  'internship-1/log-1.pdf',
  true,
  'Please revise',
);

const internship = (overrides: Record<string, unknown> = {}) => ({
  id: 'internship-1',
  studentId: 'student-1',
  status: InternshipStatus.ONGOING,
  startDate: new Date('2026-06-01T00:00:00.000Z'),
  endDate: new Date('2026-08-31T00:00:00.000Z'),
  ...overrides,
});

describe('UpdateDailyLogUseCase', () => {
  it('updates supplied daily-log fields while preserving revision and attachment metadata', async () => {
    const log = existingLog();
    const now = new Date('2026-06-10T12:00:00.000Z');
    const newLogDate = new Date('2026-06-09T00:00:00.000Z');
    const dailyLogRepository = {
      findById: vi.fn().mockResolvedValue(log),
      update: vi.fn().mockImplementation(async (value) => value),
    };
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship()) };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };

    const result = await new UpdateDailyLogUseCase(
      dailyLogRepository as never, internshipRepository as never, dateProvider,
    ).execute({
      logId: 'log-1',
      logDate: newLogDate,
      content: '  Updated content  ',
      currentUserId: 'student-1',
    });

    expect(dailyLogRepository.findById).toHaveBeenCalledWith('log-1');
    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(dateProvider.now).toHaveBeenCalledOnce();
    const updated = dailyLogRepository.update.mock.calls[0][0] as DailyLog;
    expect(updated.logDate).toBe(newLogDate);
    expect(updated.content).toBe('Updated content');
    expect(updated.createdAt).toBe(log.createdAt);
    expect(updated.updatedAt).toBe(now);
    expect(updated.revisionRequested).toBe(true);
    expect(updated.revisionFlagged).toBe(true);
    expect(updated.department).toBe('Software');
    expect(updated.attachmentStorageKey).toBe('internship-1/log-1.pdf');
    expect(updated.revisionNote).toBe('Please revise');
    expect(result).toEqual({
      id: 'log-1', internshipId: 'internship-1', logDate: '2026-06-09',
      content: 'Updated content', updatedAt: now.toISOString(),
    });
  });

  it('stops before date-provider or write access for non-owner and non-ongoing internships', async () => {
    for (const value of [
      { studentId: 'student-2', status: InternshipStatus.ONGOING, message: 'Only owner can update logs', code: 'FORBIDDEN', statusCode: 403 },
      { studentId: 'student-1', status: InternshipStatus.COMPLETED, message: 'Logs can only be updated while internship is ongoing', code: 'INVALID_STATE_TRANSITION', statusCode: 409 },
    ]) {
      const dailyLogRepository = { findById: vi.fn().mockResolvedValue(existingLog()), update: vi.fn() };
      const internshipRepository = { findById: vi.fn().mockResolvedValue(internship(value)) };
      const dateProvider = { now: vi.fn() };

      await expect(new UpdateDailyLogUseCase(dailyLogRepository as never, internshipRepository as never, dateProvider)
        .execute({ logId: 'log-1', currentUserId: 'student-1' }))
        .rejects.toMatchObject(new DomainException(value.code as never, value.message));
      expect(dateProvider.now).not.toHaveBeenCalled();
      expect(dailyLogRepository.update).not.toHaveBeenCalled();
    }
  });

  it('preserves missing-log and out-of-range date errors without writing', async () => {
    const dateProvider = { now: vi.fn() };
    const missingLogRepository = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const internshipRepository = { findById: vi.fn() };
    await expect(new UpdateDailyLogUseCase(missingLogRepository as never, internshipRepository as never, dateProvider)
      .execute({ logId: 'missing', currentUserId: 'student-1' }))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Daily log not found'));
    expect(internshipRepository.findById).not.toHaveBeenCalled();

    const repository = { findById: vi.fn().mockResolvedValue(existingLog()), update: vi.fn() };
    const inRangeCheck = { findById: vi.fn().mockResolvedValue(internship()) };
    await expect(new UpdateDailyLogUseCase(repository as never, inRangeCheck as never, dateProvider).execute({
      logId: 'log-1', currentUserId: 'student-1', logDate: new Date('2026-05-31T00:00:00.000Z'),
    })).rejects.toMatchObject(new DomainException(
      'VALIDATION_ERROR',
      'Log date must be within internship start and end dates',
    ));
    expect(repository.update).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });

  it('maps the existing unique-date database error to conflict and rethrows other errors', async () => {
    for (const error of [
      { code: '23505' },
      new Error('connection failed'),
    ]) {
      const repository = {
        findById: vi.fn().mockResolvedValue(existingLog()),
        update: vi.fn().mockRejectedValue(error),
      };
      const useCase = new UpdateDailyLogUseCase(
        repository as never,
        { findById: vi.fn().mockResolvedValue(internship()) } as never,
        { now: vi.fn().mockReturnValue(new Date('2026-06-10T12:00:00.000Z')) },
      );

      if ('code' in error) {
        await expect(useCase.execute({ logId: 'log-1', currentUserId: 'student-1' }))
          .rejects.toMatchObject(new DomainException('CONFLICT', 'A log already exists for this date'));
      } else {
        await expect(useCase.execute({ logId: 'log-1', currentUserId: 'student-1' }))
          .rejects.toBe(error);
      }
    }
  });

  it('blocks unflagged log edits and date changes during logbook revision, and clears flags on flagged update', async () => {
    const now = new Date('2026-06-10T12:00:00.000Z');
    const unflaggedLog = new DailyLog(
      'log-2',
      'internship-1',
      new Date('2026-06-03T00:00:00.000Z'),
      'Unflagged',
      now,
      now,
      false,
    );
    const blockedRepo = {
      findById: vi.fn().mockResolvedValue(unflaggedLog),
      isInLogbookRevision: vi.fn().mockResolvedValue(true),
      update: vi.fn(),
    };
    await expect(
      new UpdateDailyLogUseCase(
        blockedRepo as never,
        { findById: vi.fn().mockResolvedValue(internship()) } as never,
        { now: vi.fn().mockReturnValue(now) },
      ).execute({ logId: 'log-2', content: 'Edit', currentUserId: 'student-1' }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    const flaggedRepo = {
      findById: vi.fn().mockResolvedValue(existingLog()),
      isInLogbookRevision: vi.fn().mockResolvedValue(true),
      update: vi.fn().mockImplementation(async (value) => value),
    };
    const uc = new UpdateDailyLogUseCase(
      flaggedRepo as never,
      { findById: vi.fn().mockResolvedValue(internship()) } as never,
      { now: vi.fn().mockReturnValue(now) },
    );
    await expect(
      uc.execute({
        logId: 'log-1',
        logDate: new Date('2026-06-09T00:00:00.000Z'),
        content: 'New',
        currentUserId: 'student-1',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    await uc.execute({ logId: 'log-1', content: 'Fixed entry', currentUserId: 'student-1' });
    const saved = flaggedRepo.update.mock.calls[0][0] as DailyLog;
    expect(saved.revisionFlagged).toBe(false);
    expect(saved.revisionRequested).toBe(false);
  });
});
