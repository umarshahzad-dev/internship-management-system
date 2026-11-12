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
  it('preserves current update projection and constructor-default metadata behavior', async () => {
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
      dailyLogRepository, internshipRepository, dateProvider,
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
    // Current reconstruction passes only the original six required values, so optional metadata defaults.
    expect(updated.revisionRequested).toBe(false);
    expect(updated.revisionFlagged).toBe(false);
    expect(updated.department).toBeNull();
    expect(updated.attachmentStorageKey).toBeNull();
    expect(updated.revisionNote).toBeNull();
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

      await expect(new UpdateDailyLogUseCase(dailyLogRepository, internshipRepository, dateProvider)
        .execute({ logId: 'log-1', currentUserId: 'student-1' }))
        .rejects.toMatchObject(new DomainException(value.code as never, value.message, value.statusCode));
      expect(dateProvider.now).not.toHaveBeenCalled();
      expect(dailyLogRepository.update).not.toHaveBeenCalled();
    }
  });

  it('preserves missing-log and out-of-range date errors without writing', async () => {
    const dateProvider = { now: vi.fn() };
    const missingLogRepository = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const internshipRepository = { findById: vi.fn() };
    await expect(new UpdateDailyLogUseCase(missingLogRepository, internshipRepository, dateProvider)
      .execute({ logId: 'missing', currentUserId: 'student-1' }))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Daily log not found', 404));
    expect(internshipRepository.findById).not.toHaveBeenCalled();

    const repository = { findById: vi.fn().mockResolvedValue(existingLog()), update: vi.fn() };
    const inRangeCheck = { findById: vi.fn().mockResolvedValue(internship()) };
    await expect(new UpdateDailyLogUseCase(repository, inRangeCheck, dateProvider).execute({
      logId: 'log-1', currentUserId: 'student-1', logDate: new Date('2026-05-31T00:00:00.000Z'),
    })).rejects.toMatchObject(new DomainException(
      'VALIDATION_ERROR',
      'Log date must be within internship start and end dates',
      400,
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
        repository,
        { findById: vi.fn().mockResolvedValue(internship()) },
        { now: vi.fn().mockReturnValue(new Date('2026-06-10T12:00:00.000Z')) },
      );

      if ('code' in error) {
        await expect(useCase.execute({ logId: 'log-1', currentUserId: 'student-1' }))
          .rejects.toMatchObject(new DomainException('CONFLICT', 'A log already exists for this date', 409));
      } else {
        await expect(useCase.execute({ logId: 'log-1', currentUserId: 'student-1' }))
          .rejects.toBe(error);
      }
    }
  });
});
