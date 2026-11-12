import { describe, expect, it, vi } from 'vitest';
import { Department } from '../../../domain/entities/department.entity';
import { UpdateDepartmentUseCase } from './update-department.use-case';

describe('UpdateDepartmentUseCase', () => {
  const createdAt = new Date('2025-01-02T03:04:05.000Z');
  const updatedAt = new Date('2026-07-08T09:10:11.000Z');

  function createExisting() {
    return new Department(
      'department-1',
      'Computer Science',
      'Engineering',
      createdAt,
      new Date('2025-02-03T04:05:06.000Z'),
      'Ada Lovelace',
      'Dean',
      15,
      45,
    );
  }

  it('preserves trimming, omitted-field fallbacks, existing metadata, and timestamps', async () => {
    const existing = createExisting();
    const repository = {
      findById: vi.fn().mockResolvedValue(existing),
      findByName: vi.fn().mockResolvedValue(null),
      update: vi.fn(async (department) => department),
    };
    const dates = { now: vi.fn().mockReturnValue(updatedAt) };
    const useCase = new UpdateDepartmentUseCase(repository as never, dates as never);

    const result = await useCase.execute('department-1', {
      name: '  Computer Engineering  ',
      facultyName: '   ',
    });

    expect(repository.findById).toHaveBeenCalledWith('department-1');
    expect(repository.findByName).toHaveBeenCalledWith('Computer Engineering');
    const saved = repository.update.mock.calls[0][0];
    expect(saved).toMatchObject({
      id: 'department-1',
      name: 'Computer Engineering',
      facultyName: 'Engineering',
      headFullName: 'Ada Lovelace',
      headTitle: 'Dean',
      minInternshipDays: 15,
      maxInternshipDays: 45,
      createdAt,
      updatedAt,
    });
    expect(result).toEqual({
      id: 'department-1',
      name: 'Computer Engineering',
      facultyName: 'Engineering',
      minInternshipDays: 15,
      maxInternshipDays: 45,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    });
  });

  it('preserves the not-found response without performing duplicate or write checks', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(null),
      findByName: vi.fn(),
      update: vi.fn(),
    };
    const useCase = new UpdateDepartmentUseCase(repository as never, { now: vi.fn() } as never);

    await expect(useCase.execute('missing', {})).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'Department not found',
    });
    expect(repository.findByName).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('preserves the duplicate-name conflict and skips persistence', async () => {
    const existing = createExisting();
    const duplicate = new Department('department-2', 'Other', 'Science', createdAt, updatedAt);
    const repository = {
      findById: vi.fn().mockResolvedValue(existing),
      findByName: vi.fn().mockResolvedValue(duplicate),
      update: vi.fn(),
    };
    const useCase = new UpdateDepartmentUseCase(repository as never, { now: vi.fn() } as never);

    await expect(useCase.execute('department-1', { name: 'Other' })).rejects.toMatchObject({
      code: 'CONFLICT',
      statusCode: 409,
      message: 'Department name already exists',
    });
    expect(repository.update).not.toHaveBeenCalled();
  });
});
