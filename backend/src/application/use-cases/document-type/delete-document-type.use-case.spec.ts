import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DeleteDocumentTypeUseCase } from './delete-document-type.use-case';

describe('DeleteDocumentTypeUseCase', () => {
  it('looks up the document type before deleting it by id', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({ id: 'type-1', departmentId: 'department-1' }),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    await expect(new DeleteDocumentTypeUseCase(repository as never).execute('type-1', 'department-1'))
      .resolves.toBeUndefined();

    expect(repository.findById).toHaveBeenCalledWith('type-1');
    expect(repository.delete).toHaveBeenCalledWith('type-1');
    expect(repository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(repository.delete.mock.invocationCallOrder[0]);
  });

  it('preserves not-found behavior and skips the delete operation', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), delete: vi.fn() };

    await expect(new DeleteDocumentTypeUseCase(repository as never).execute('missing', 'department-1'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Document type not found'));
    expect(repository.findById).toHaveBeenCalledWith('missing');
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('rejects cross-department deletion without calling repository.delete', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({ id: 'type-1', departmentId: 'department-1' }),
      delete: vi.fn(),
    };

    await expect(new DeleteDocumentTypeUseCase(repository as never).execute('type-1', 'department-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
