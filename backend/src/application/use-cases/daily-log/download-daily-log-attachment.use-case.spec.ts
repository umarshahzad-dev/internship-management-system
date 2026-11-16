import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DailyLog } from '../../../domain/entities/daily-log.entity';
import { DownloadDailyLogAttachmentUseCase } from './download-daily-log-attachment.use-case';

const attachmentLog = () => new DailyLog(
  'log-1',
  'internship-1',
  new Date('2026-06-02T00:00:00.000Z'),
  'Existing content',
  new Date('2026-06-02T10:00:00.000Z'),
  new Date('2026-06-02T10:00:00.000Z'),
  false,
  null,
  'internship-1/log-1.pdf',
);

describe('DownloadDailyLogAttachmentUseCase', () => {
  it('loads the current log and returns the same storage key, date and bytes', async () => {
    const log = attachmentLog();
    const buffer = Buffer.from('pdf bytes');
    const repository = { findById: vi.fn().mockResolvedValue(log) };
    const storage = { get: vi.fn().mockResolvedValue(buffer) };

    await expect(new DownloadDailyLogAttachmentUseCase(repository, storage).execute('log-1'))
      .resolves.toEqual({ storageKey: log.attachmentStorageKey, logDate: log.logDate, buffer });
    expect(repository.findById).toHaveBeenCalledWith('log-1');
    expect(storage.get).toHaveBeenCalledWith(log.attachmentStorageKey);
  });

  it('keeps the existing not-found response for a missing log or attachment', async () => {
    for (const log of [null, new DailyLog(
      'log-1', 'internship-1', new Date('2026-06-02T00:00:00.000Z'), 'Existing content',
      new Date('2026-06-02T10:00:00.000Z'), new Date('2026-06-02T10:00:00.000Z'),
    )]) {
      const repository = { findById: vi.fn().mockResolvedValue(log) };
      const storage = { get: vi.fn() };

      await expect(new DownloadDailyLogAttachmentUseCase(repository, storage).execute('log-1'))
        .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Ek dosya bulunamadı', 404));
      expect(storage.get).not.toHaveBeenCalled();
    }
  });

  it('propagates storage errors unchanged', async () => {
    const error = new Error('storage unavailable');
    const storage = { get: vi.fn().mockRejectedValue(error) };
    const useCase = new DownloadDailyLogAttachmentUseCase(
      { findById: vi.fn().mockResolvedValue(attachmentLog()) },
      storage,
    );

    await expect(useCase.execute('log-1')).rejects.toBe(error);
  });
});
