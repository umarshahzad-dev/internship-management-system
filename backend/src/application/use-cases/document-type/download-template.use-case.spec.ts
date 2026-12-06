import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DownloadTemplateUseCase } from './download-template.use-case';

describe('DownloadTemplateUseCase', () => {
  it('loads the configured template path and returns the stored bytes', async () => {
    const bytes = Buffer.from('template-content');
    const repository = {
      findById: vi.fn().mockResolvedValue({
        id: 'type-1',
        departmentId: 'department-1',
        templatePath: 'templates/type-1.pdf',
      }),
    };
    const fileStorage = { get: vi.fn().mockResolvedValue(bytes) };

    await expect(new DownloadTemplateUseCase(repository as never, fileStorage as never)
      .execute('type-1', 'department-1')).resolves.toBe(bytes);
    expect(repository.findById).toHaveBeenCalledWith('type-1');
    expect(fileStorage.get).toHaveBeenCalledWith('templates/type-1.pdf');
  });

  it('allows global templates whose departmentId is null', async () => {
    const bytes = Buffer.from('global-template');
    const repository = {
      findById: vi.fn().mockResolvedValue({
        id: 'type-global',
        departmentId: null,
        templatePath: 'templates/global.pdf',
      }),
    };
    const fileStorage = { get: vi.fn().mockResolvedValue(bytes) };

    await expect(new DownloadTemplateUseCase(repository as never, fileStorage as never)
      .execute('type-global', 'department-2')).resolves.toBe(bytes);
    expect(fileStorage.get).toHaveBeenCalledWith('templates/global.pdf');
  });

  it('rejects cross-department template downloads before accessing storage', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({
        id: 'type-1',
        departmentId: 'department-1',
        templatePath: 'templates/type-1.pdf',
      }),
    };
    const fileStorage = { get: vi.fn() };

    await expect(new DownloadTemplateUseCase(repository as never, fileStorage as never)
      .execute('type-1', 'department-2')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(fileStorage.get).not.toHaveBeenCalled();
  });

  it.each([
    ['missing document type', null],
    ['document type without a template', { id: 'type-1', departmentId: 'department-1', templatePath: null }],
  ])('preserves not-found behavior for %s without accessing storage', async (_case, record) => {
    const repository = { findById: vi.fn().mockResolvedValue(record) };
    const fileStorage = { get: vi.fn() };

    await expect(new DownloadTemplateUseCase(repository as never, fileStorage as never)
      .execute('type-1', 'department-1')).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'Template not found'),
    );
    expect(fileStorage.get).not.toHaveBeenCalled();
  });
});
