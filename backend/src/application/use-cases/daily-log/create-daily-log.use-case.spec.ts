import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DailyLog } from '../../../domain/entities/daily-log.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { CreateDailyLogUseCase } from './create-daily-log.use-case';

const internship = (overrides: Record<string, unknown> = {}) => ({
  id: 'internship-1', studentId: 'student-1', status: InternshipStatus.ONGOING,
  startDate: new Date('2026-06-01T00:00:00.000Z'), endDate: new Date('2026-08-31T00:00:00.000Z'),
  ...overrides,
});

describe('CreateDailyLogUseCase', () => {
  it('creates an owner log with one timestamp and returns the existing projection', async () => {
    const now = new Date('2026-06-10T12:00:00.000Z');
    const logDate = new Date('2026-06-09T00:00:00.000Z');
    const repository = {
      create: vi.fn().mockImplementation(async (log) => log),
    };
    const internships = { findById: vi.fn().mockResolvedValue(internship()) };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new CreateDailyLogUseCase(repository, internships, dates).execute({
      internshipId: 'internship-1', currentUserId: 'student-1', logDate, content: '  Work done  ',
    });

    expect(internships.findById).toHaveBeenCalledWith('internship-1');
    expect(dates.now).toHaveBeenCalledOnce();
    const created = repository.create.mock.calls[0][0] as DailyLog;
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(created.internshipId).toBe('internship-1');
    expect(created.logDate).toBe(logDate);
    expect(created.content).toBe('Work done');
    expect(created.createdAt).toBe(now);
    expect(created.updatedAt).toBe(now);
    expect(result).toEqual({
      id: created.id, internshipId: 'internship-1', logDate: '2026-06-09',
      content: 'Work done', updatedAt: now.toISOString(),
    });
  });

  it('rejects missing internship, non-owner, non-ongoing state, and out-of-range dates before writing', async () => {
    const cases = [
      {
        internship: null, code: 'NOT_FOUND', message: 'Internship not found', status: 404,
        userId: 'student-1', date: new Date('2026-06-09T00:00:00.000Z'),
      },
      {
        internship: internship({ studentId: 'student-2' }), code: 'FORBIDDEN', message: 'Only owner can create logs', status: 403,
        userId: 'student-1', date: new Date('2026-06-09T00:00:00.000Z'),
      },
      {
        internship: internship({ status: InternshipStatus.COMPLETED }), code: 'INVALID_STATE_TRANSITION', message: 'Logs can only be created while internship is ongoing', status: 409,
        userId: 'student-1', date: new Date('2026-06-09T00:00:00.000Z'),
      },
      {
        internship: internship(), code: 'VALIDATION_ERROR', message: 'Log date must be within internship start and end dates', status: 400,
        userId: 'student-1', date: new Date('2026-05-31T00:00:00.000Z'),
      },
    ];

    for (const value of cases) {
      const repository = { create: vi.fn() };
      const internships = { findById: vi.fn().mockResolvedValue(value.internship) };
      const dates = { now: vi.fn() };
      await expect(new CreateDailyLogUseCase(repository, internships, dates).execute({
        internshipId: 'internship-1', currentUserId: value.userId, logDate: value.date, content: 'Work',
      })).rejects.toMatchObject(new DomainException(value.code as never, value.message));
      expect(repository.create).not.toHaveBeenCalled();
      expect(dates.now).not.toHaveBeenCalled();
    }
  });

  it('maps a unique-date database error to the existing conflict response and rethrows other errors', async () => {
    for (const error of [{ code: '23505' }, new Error('database unavailable')]) {
      const repository = { create: vi.fn().mockRejectedValue(error) };
      const useCase = new CreateDailyLogUseCase(
        repository,
        { findById: vi.fn().mockResolvedValue(internship()) },
        { now: vi.fn().mockReturnValue(new Date('2026-06-10T12:00:00.000Z')) },
      );
      const input = {
        internshipId: 'internship-1', currentUserId: 'student-1',
        logDate: new Date('2026-06-09T00:00:00.000Z'), content: 'Work',
      };

      if ('code' in error) {
        await expect(useCase.execute(input))
          .rejects.toMatchObject(new DomainException('CONFLICT', 'A log already exists for this date'));
      } else {
        await expect(useCase.execute(input)).rejects.toBe(error);
      }
    }
  });

  it('rejects future daily-log dates without persisting', async () => {
    const repository = { create: vi.fn() };
    const useCase = new CreateDailyLogUseCase(
      repository as never,
      { findById: vi.fn().mockResolvedValue(internship()) } as never,
      { now: vi.fn().mockReturnValue(new Date('2026-06-08T12:00:00.000Z')) } as never,
    );

    await expect(
      useCase.execute({
        internshipId: 'internship-1',
        currentUserId: 'student-1',
        logDate: new Date('2026-06-09T00:00:00.000Z'),
        content: 'Future log attempt',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('blocks creating new daily logs while internship is in logbook revision mode (D4)', async () => {
    const repository = {
      create: vi.fn(),
      isInLogbookRevision: vi.fn().mockResolvedValue(true),
    };
    const useCase = new CreateDailyLogUseCase(
      repository as never,
      { findById: vi.fn().mockResolvedValue(internship()) } as never,
      { now: vi.fn() } as never,
    );

    await expect(
      useCase.execute({
        internshipId: 'internship-1',
        currentUserId: 'student-1',
        logDate: new Date('2026-06-09T00:00:00.000Z'),
        content: 'Blocked create',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
    expect(repository.create).not.toHaveBeenCalled();
  });
});
