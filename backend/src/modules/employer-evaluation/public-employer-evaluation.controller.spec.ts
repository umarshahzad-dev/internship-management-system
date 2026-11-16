import { describe, expect, it, vi } from 'vitest';
import { PublicEmployerEvaluationController } from './public-employer-evaluation.controller';
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case';
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case';
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case';
import { DownloadEmployerEvaluationDailyLogAttachmentUseCase } from '../../application/use-cases/employer-evaluation/download-employer-evaluation-daily-log-attachment.use-case';
import { DomainException } from '../../common/exceptions/domain.exception';
import { buildDailyLogAttachmentHeaders } from '../../common/http/daily-log-attachment-response';

describe('PublicEmployerEvaluationController daily-log attachment', () => {
  function createController() {
    const downloadAttachment = {
      execute: vi.fn().mockResolvedValue({
        storageKey: 'daily-logs/log-1.pdf',
        logDate: new Date('2026-05-01T00:00:00.000Z'),
        buffer: Buffer.from('daily-log-pdf'),
      }),
    };
    const controller = new PublicEmployerEvaluationController(
      {} as ValidateEmployerTokenUseCase,
      {} as SubmitDigitalEvaluationUseCase,
      {} as GetEmployerEvaluationDailyLogsUseCase,
      downloadAttachment as unknown as DownloadEmployerEvaluationDailyLogAttachmentUseCase,
    );
    const response = { set: vi.fn(), send: vi.fn() };
    return { controller, downloadAttachment, response };
  }

  it('passes the token and log ID to the application operation and keeps the HTTP headers/body', async () => {
    const { controller, downloadAttachment, response } = createController();

    await controller.downloadAttachment('log-1', 'plain-token', response as any);

    expect(downloadAttachment.execute).toHaveBeenCalledWith({
      logId: 'log-1', plainToken: 'plain-token',
    });
    const buffer = Buffer.from('daily-log-pdf');
    expect(response.set).toHaveBeenCalledWith(
      buildDailyLogAttachmentHeaders('daily-logs/log-1.pdf', new Date('2026-05-01T00:00:00.000Z'), buffer.length),
    );
    expect(response.send).toHaveBeenCalledWith(buffer);
  });

  it('rejects a missing token before invoking the application operation', async () => {
    const { controller, downloadAttachment, response } = createController();

    await expect(controller.downloadAttachment('log-1', '', response as any)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR', statusCode: 400, message: 'Token is required',
    });
    expect(downloadAttachment.execute).not.toHaveBeenCalled();
    expect(response.set).not.toHaveBeenCalled();
    expect(response.send).not.toHaveBeenCalled();
  });

  it('preserves not-found and storage errors from the application operation', async () => {
    const { controller, downloadAttachment, response } = createController();
    downloadAttachment.execute.mockRejectedValue(
      new DomainException('NOT_FOUND', 'Ek dosya bulunamadı', 404),
    );
    await expect(controller.downloadAttachment('log-1', 'plain-token', response as any)).rejects.toMatchObject({
      code: 'NOT_FOUND', statusCode: 404, message: 'Ek dosya bulunamadı',
    });

    downloadAttachment.execute.mockRejectedValue(new Error('Storage unavailable'));
    await expect(controller.downloadAttachment('log-1', 'plain-token', response as any)).rejects.toThrow(
      'Storage unavailable',
    );
    expect(response.set).not.toHaveBeenCalled();
    expect(response.send).not.toHaveBeenCalled();
  });
});
