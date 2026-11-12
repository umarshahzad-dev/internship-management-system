import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { DownloadSgkDocumentUseCase } from './download-sgk-document.use-case';

const createUseCase = (options: {
  tracking?: SgkTracking | null;
  departmentId?: string | null;
} = {}) => {
  const tracking = 'tracking' in options ? options.tracking : new SgkTracking(
    'sgk-1',
    'internship-1',
    SgkStatus.PENDING,
    'documents/sgk.pdf',
    new Date('2026-01-01T00:00:00.000Z'),
    new Date('2026-01-02T00:00:00.000Z'),
  );
  const sgkRepository = { findById: vi.fn().mockResolvedValue(tracking) };
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(options.departmentId === null ? null : {
      id: 'internship-1',
      departmentId: options.departmentId ?? 'department-1',
    }),
  };
  const buffer = Buffer.from('private-sgk-document');
  const storage = { get: vi.fn().mockResolvedValue(buffer) };
  return {
    useCase: new DownloadSgkDocumentUseCase(
      sgkRepository as never,
      internshipRepository as never,
      storage as never,
    ),
    sgkRepository,
    internshipRepository,
    storage,
    buffer,
  };
};

describe('DownloadSgkDocumentUseCase', () => {
  it('checks department ownership before reading storage and preserves download metadata', async () => {
    const { useCase, sgkRepository, internshipRepository, storage, buffer } = createUseCase();

    await expect(useCase.execute('sgk-1', 'department-1')).resolves.toEqual({
      buffer,
      filename: 'sgk-sgk-1.pdf',
    });
    expect(sgkRepository.findById).toHaveBeenCalledWith('sgk-1');
    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(storage.get).toHaveBeenCalledWith('documents/sgk.pdf');
    expect(internshipRepository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(storage.get.mock.invocationCallOrder[0]);
  });

  it('preserves missing-tracking behavior without later reads', async () => {
    const { useCase, internshipRepository, storage } = createUseCase({ tracking: null });

    await expect(useCase.execute('missing', 'department-1')).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'SGK tracking not found', 404),
    );
    expect(internshipRepository.findById).not.toHaveBeenCalled();
    expect(storage.get).not.toHaveBeenCalled();
  });

  it('preserves missing-document behavior before internship lookup or storage access', async () => {
    const { useCase, internshipRepository, storage } = createUseCase({
      tracking: new SgkTracking(
        'sgk-1', 'internship-1', SgkStatus.PENDING, null,
        new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-02T00:00:00.000Z'),
      ),
    });

    await expect(useCase.execute('sgk-1', 'department-1')).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'SGK document not found', 404),
    );
    expect(internshipRepository.findById).not.toHaveBeenCalled();
    expect(storage.get).not.toHaveBeenCalled();
  });

  it.each([
    ['missing', null],
    ['another department', 'department-2'],
  ])('preserves department denial for %s and never reads storage', async (_case, departmentId) => {
    const { useCase, storage } = createUseCase({ departmentId });

    await expect(useCase.execute('sgk-1', 'department-1')).rejects.toMatchObject(
      new DomainException('FORBIDDEN', 'User cannot access SGK for other departments', 403),
    );
    expect(storage.get).not.toHaveBeenCalled();
  });
});
