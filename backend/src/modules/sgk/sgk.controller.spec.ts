import { describe, expect, it, vi } from 'vitest';
import { AuthenticatedRequest } from '../auth/guards/auth.guard';
import { SgkController } from './sgk.controller';

describe('SgkController document upload routes', () => {
  const request = {
    user: { id: 'admin-1', departmentId: 'department-1' },
  } as AuthenticatedRequest;
  const file = { buffer: Buffer.from('pdf') } as Express.Multer.File;

  function createController() {
    const uploadSgkDocumentUseCase = { execute: vi.fn().mockResolvedValue({ success: true }) };
    const controller = new SgkController(
      {} as never,
      {} as never,
      uploadSgkDocumentUseCase as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    return { controller, uploadSgkDocumentUseCase };
  }

  it('sends the same upload command through both existing document routes', async () => {
    const { controller, uploadSgkDocumentUseCase } = createController();

    await controller.uploadDocument('tracking-1', file, request);
    await controller.uploadDocumentCanonical('tracking-1', file, request);

    expect(uploadSgkDocumentUseCase.execute).toHaveBeenNthCalledWith(1, {
      sgkTrackingId: 'tracking-1',
      userId: 'admin-1',
      departmentId: 'department-1',
      file,
    });
    expect(uploadSgkDocumentUseCase.execute).toHaveBeenNthCalledWith(2, {
      sgkTrackingId: 'tracking-1',
      userId: 'admin-1',
      departmentId: 'department-1',
      file,
    });
  });

  it('preserves the required-file error on both upload routes', async () => {
    const { controller } = createController();

    await expect(
      controller.uploadDocument('tracking-1', undefined as never, request),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
    await expect(
      controller.uploadDocumentCanonical('tracking-1', undefined as never, request),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
  });
});
