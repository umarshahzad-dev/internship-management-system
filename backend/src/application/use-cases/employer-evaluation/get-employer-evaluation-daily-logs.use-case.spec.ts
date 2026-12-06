import { describe, expect, it, vi } from 'vitest';
import { GetEmployerEvaluationDailyLogsUseCase } from './get-employer-evaluation-daily-logs.use-case';

describe('GetEmployerEvaluationDailyLogsUseCase', () => {
  it('returns only dated log entries for the internship bound to a valid evaluation token', async () => {
    const validateEmployerTokenUseCase = {
      execute: vi.fn().mockResolvedValue({ internshipId: 'internship-1' }),
    };
    const dailyLogRepository = {
      findByInternship: vi.fn().mockResolvedValue([
        {
          logDate: new Date('2026-08-01T00:00:00.000Z'),
          content: 'Implemented the assigned module.',
        },
      ]),
    };
    const useCase = new GetEmployerEvaluationDailyLogsUseCase(
      validateEmployerTokenUseCase as any,
      dailyLogRepository as any,
    );

    await expect(useCase.execute('valid-evaluation-token')).resolves.toEqual([
      {
        logDate: '2026-08-01',
        content: 'Implemented the assigned module.',
      },
    ]);
    expect(validateEmployerTokenUseCase.execute).toHaveBeenCalledWith({
      plainToken: 'valid-evaluation-token',
    });
    expect(dailyLogRepository.findByInternship).toHaveBeenCalledWith(
      'internship-1',
    );
  });

  it('preserves optional log fields and encodes the token in attachment links', async () => {
    const token = 'token &value';
    const validateEmployerTokenUseCase = {
      execute: vi.fn().mockResolvedValue({ internshipId: 'internship-2' }),
    };
    const dailyLogRepository = {
      findByInternship: vi.fn().mockResolvedValue([
        {
          id: 'log-1',
          logDate: new Date('2026-08-02T23:00:00.000Z'),
          content: 'Attached log',
          department: 'Engineering',
          attachmentStorageKey: 'private/log-1.pdf',
        },
        {
          logDate: new Date('2026-08-03T00:00:00.000Z'),
          content: 'No attachment',
          department: null,
          attachmentStorageKey: null,
        },
      ]),
    };
    const useCase = new GetEmployerEvaluationDailyLogsUseCase(
      validateEmployerTokenUseCase as any,
      dailyLogRepository as any,
    );

    await expect(useCase.execute(token)).resolves.toEqual([
      {
        id: 'log-1',
        logDate: '2026-08-02',
        content: 'Attached log',
        department: 'Engineering',
        attachmentUrl: '/employer-evaluation/daily-logs/log-1/attachment?token=token%20%26value',
      },
      {
        logDate: '2026-08-03',
        content: 'No attachment',
      },
    ]);
    expect(validateEmployerTokenUseCase.execute).toHaveBeenCalledWith({ plainToken: token });
  });

  it('does not query daily logs when employer-token validation fails', async () => {
    const error = new Error('invalid token');
    const validateEmployerTokenUseCase = { execute: vi.fn().mockRejectedValue(error) };
    const dailyLogRepository = { findByInternship: vi.fn() };
    const useCase = new GetEmployerEvaluationDailyLogsUseCase(
      validateEmployerTokenUseCase as any,
      dailyLogRepository as any,
    );

    await expect(useCase.execute('invalid-token')).rejects.toBe(error);
    expect(dailyLogRepository.findByInternship).not.toHaveBeenCalled();
  });
});
