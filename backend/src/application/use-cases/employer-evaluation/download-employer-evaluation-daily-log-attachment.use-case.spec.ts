import { describe, expect, it, vi } from 'vitest';
import { DownloadEmployerEvaluationDailyLogAttachmentUseCase } from './download-employer-evaluation-daily-log-attachment.use-case';
import { ValidateEmployerTokenUseCase } from './validate-employer-token.use-case';

describe('DownloadEmployerEvaluationDailyLogAttachmentUseCase', () => {
  function createUseCase() {
    const calls: string[] = [];
    const validateToken = {
      execute: vi.fn().mockImplementation(async () => {
        calls.push('validate-token');
        return { valid: true, internshipId: 'internship-1' };
      }),
    };
    const dailyLogs = {
      findById: vi.fn().mockImplementation(async () => {
        calls.push('find-log');
        return {
          id: 'log-1',
          internshipId: 'internship-1',
          attachmentStorageKey: 'daily-logs/log-1.pdf',
          logDate: new Date('2026-05-01T00:00:00.000Z'),
        };
      }),
    };
    const storage = {
      get: vi.fn().mockImplementation(async () => {
        calls.push('read-storage');
        return Buffer.from('daily-log-pdf');
      }),
    };
    const useCase = new DownloadEmployerEvaluationDailyLogAttachmentUseCase(
      validateToken as unknown as ValidateEmployerTokenUseCase,
      dailyLogs as any,
      storage as any,
    );
    return { useCase, calls, validateToken, dailyLogs, storage };
  }

  it('validates the token before reading an attachment scoped to its internship', async () => {
    const { useCase, calls, validateToken, dailyLogs, storage } = createUseCase();

    await expect(useCase.execute({ logId: 'log-1', plainToken: 'plain-token' })).resolves.toEqual({
      storageKey: 'daily-logs/log-1.pdf',
      logDate: new Date('2026-05-01T00:00:00.000Z'),
      buffer: Buffer.from('daily-log-pdf'),
    });

    expect(calls).toEqual(['validate-token', 'find-log', 'read-storage']);
    expect(validateToken.execute).toHaveBeenCalledWith({ plainToken: 'plain-token' });
    expect(dailyLogs.findById).toHaveBeenCalledWith('log-1');
    expect(storage.get).toHaveBeenCalledWith('daily-logs/log-1.pdf');
  });

  it.each([
    { id: 'log-1', internshipId: 'other-internship', attachmentStorageKey: 'daily-logs/log-1.pdf' },
    null,
    { id: 'log-1', internshipId: 'internship-1', attachmentStorageKey: null },
  ])('returns the existing not-found error for missing, unscoped, or unattached logs', async (log) => {
    const { useCase, dailyLogs, storage } = createUseCase();
    dailyLogs.findById.mockResolvedValue(log);

    await expect(useCase.execute({ logId: 'log-1', plainToken: 'plain-token' })).rejects.toMatchObject({
      code: 'NOT_FOUND', statusCode: 404, message: 'Ek dosya bulunamadı',
    });
    expect(storage.get).not.toHaveBeenCalled();
  });

  it('stops before the log lookup when token validation fails', async () => {
    const { useCase, validateToken, dailyLogs, storage } = createUseCase();
    validateToken.execute.mockRejectedValue(new Error('Invalid token'));

    await expect(useCase.execute({ logId: 'log-1', plainToken: 'bad-token' })).rejects.toThrow('Invalid token');
    expect(dailyLogs.findById).not.toHaveBeenCalled();
    expect(storage.get).not.toHaveBeenCalled();
  });

  it('propagates storage failures', async () => {
    const { useCase, storage } = createUseCase();
    storage.get.mockRejectedValue(new Error('Storage unavailable'));

    await expect(useCase.execute({ logId: 'log-1', plainToken: 'plain-token' })).rejects.toThrow(
      'Storage unavailable',
    );
  });
});
