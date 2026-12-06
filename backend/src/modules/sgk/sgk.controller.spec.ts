import { describe, expect, it, vi } from 'vitest';
import { AuthenticatedRequest } from '../auth/guards/auth.guard';
import { SgkController } from './sgk.controller';

describe('SgkController document upload routes', () => {
  const request = {
    user: { id: 'admin-1', departmentId: 'department-1' },
  } as AuthenticatedRequest;
  const file = { buffer: Buffer.from('pdf') } as Express.Multer.File;

  function createController() {
    const listSgkRecordsUseCase = {
      executePaginated: vi.fn().mockResolvedValue({
        items: [{ id: 'record-2' }],
        page: 2,
        pageSize: 1,
        total: 2,
      }),
    };
    const uploadSgkDocumentUseCase = { execute: vi.fn().mockResolvedValue({ success: true }) };
    const controller = new SgkController(
      {} as never,
      listSgkRecordsUseCase as never,
      uploadSgkDocumentUseCase as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    return { controller, listSgkRecordsUseCase, uploadSgkDocumentUseCase };
  }

  it('preserves department scoping and pagination across both list routes', async () => {
    const { controller, listSgkRecordsUseCase } = createController();

    await expect(controller.list(request, '2', '1')).resolves.toEqual({
      items: [{ id: 'record-2' }],
      page: 2,
      pageSize: 1,
      total: 2,
    });
    await expect(controller.listByDepartment(request, '2', '1')).resolves.toEqual({
      items: [{ id: 'record-2' }],
      page: 2,
      pageSize: 1,
      total: 2,
    });

    expect(listSgkRecordsUseCase.executePaginated).toHaveBeenNthCalledWith(1, 'department-1', {
      page: '2',
      pageSize: '1',
      status: undefined,
      search: undefined,
    });
    expect(listSgkRecordsUseCase.executePaginated).toHaveBeenNthCalledWith(2, 'department-1', {
      page: '2',
      pageSize: '1',
      status: undefined,
      search: undefined,
    });
  });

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
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(
      controller.uploadDocumentCanonical('tracking-1', undefined as never, request),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
