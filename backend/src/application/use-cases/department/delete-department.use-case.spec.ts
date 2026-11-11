import { describe, expect, it, vi } from 'vitest';
import { IDepartmentDeletionRepository } from '../../ports/department-deletion.repository.port';
import { DeleteDepartmentUseCase } from './delete-department.use-case';

describe('DeleteDepartmentUseCase', () => {
  function createUseCase(overrides?: Partial<IDepartmentDeletionRepository>) {
    const repository = {
      departmentExists: vi.fn().mockResolvedValue(true),
      countUsers: vi.fn().mockResolvedValue(0),
      countInternships: vi.fn().mockResolvedValue(0),
      delete: vi.fn().mockResolvedValue(undefined),
      ...overrides,
    };
    return {
      useCase: new DeleteDepartmentUseCase(
        repository as IDepartmentDeletionRepository,
      ),
      repository,
    };
  }

  it('returns the same success response after the reference counts pass', async () => {
    const { useCase, repository } = createUseCase();

    await expect(useCase.execute('department-1')).resolves.toEqual({
      success: true,
      message: 'Bölüm başarıyla silindi.',
    });
    expect(repository.departmentExists).toHaveBeenCalledOnce();
    expect(repository.countUsers).toHaveBeenCalledOnce();
    expect(repository.countInternships).toHaveBeenCalledOnce();
    expect(repository.delete).toHaveBeenCalledOnce();
  });

  it('returns the existing not-found error without running counts', async () => {
    const { useCase, repository } = createUseCase({
      departmentExists: vi.fn().mockResolvedValue(false),
    });

    await expect(useCase.execute('department-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'Bölüm bulunamadı.',
    });
    expect(repository.countUsers).not.toHaveBeenCalled();
    expect(repository.countInternships).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('returns the existing conflict when users reference the department', async () => {
    const { useCase, repository } = createUseCase({
      countUsers: vi.fn().mockResolvedValue(2),
    });

    await expect(useCase.execute('department-1')).rejects.toMatchObject({
      code: 'CONFLICT',
      statusCode: 409,
      message: 'Bu bölüme kayıtlı 2 kullanıcı bulunmaktadır. Bölüm silinemez.',
    });
    expect(repository.countInternships).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('returns the existing conflict when internships reference the department', async () => {
    const { useCase, repository } = createUseCase({
      countInternships: vi.fn().mockResolvedValue(3),
    });

    await expect(useCase.execute('department-1')).rejects.toMatchObject({
      code: 'CONFLICT',
      statusCode: 409,
      message: 'Bu bölüme ait 3 staj kaydı bulunmaktadır. Bölüm silinemez.',
    });
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
