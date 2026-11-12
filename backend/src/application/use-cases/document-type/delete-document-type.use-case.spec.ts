import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DeleteDocumentTypeUseCase } from './delete-document-type.use-case';

describe('DeleteDocumentTypeUseCase', () => {
  it('looks up the document type before deleting it by id', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({ id: 'type-1' }),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    await expect(new DeleteDocumentTypeUseCase(repository as never).execute('type-1'))
      .resolves.toBeUndefined();

    expect(repository.findById).toHaveBeenCalledWith('type-1');
    expect(repository.delete).toHaveBeenCalledWith('type-1');
    expect(repository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(repository.delete.mock.invocationCallOrder[0]);
  });

  it('preserves not-found behavior and skips the delete operation', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), delete: vi.fn() };

    await expect(new DeleteDocumentTypeUseCase(repository as never).execute('missing'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Document type not found', 404));
    expect(repository.findById).toHaveBeenCalledWith('missing');
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
