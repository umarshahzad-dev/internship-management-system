import { describe, expect, it, vi } from 'vitest';
import { Department } from '../../../domain/entities/department.entity';
import { ListDepartmentsUseCase } from './list-departments.use-case';

describe('ListDepartmentsUseCase', () => {
  const createdAt = new Date('2026-01-02T03:04:05.000Z');
  const updatedAt = new Date('2026-02-03T04:05:06.000Z');

  function createDepartment(id: string, name: string, facultyName: string) {
    return new Department(id, name, facultyName, createdAt, updatedAt);
  }

  it('preserves department projection, defaults, dates, and Turkish search', async () => {
    const department = createDepartment('d1', 'Bilgisayar Mühendisliği', 'Mühendislik Fakültesi');
    const repository = { findAll: vi.fn().mockResolvedValue([department]) };
    const useCase = new ListDepartmentsUseCase(repository as never);

    await expect(useCase.execute({ search: 'bilgisayar' })).resolves.toMatchObject({
      items: [{
        id: 'd1',
        name: 'Bilgisayar Mühendisliği',
        facultyName: 'Mühendislik Fakültesi',
        minInternshipDays: 20,
        maxInternshipDays: 60,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      }],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    expect(repository.findAll).toHaveBeenCalledOnce();
  });

  it('preserves name/faculty sorting, direction, and pagination', async () => {
    const repository = {
      findAll: vi.fn().mockResolvedValue([
        createDepartment('d1', 'Zooloji', 'Fen'),
        createDepartment('d2', 'Biyoloji', 'Mühendislik'),
        createDepartment('d3', 'Kimya', 'Fen'),
      ]),
    };
    const useCase = new ListDepartmentsUseCase(repository as never);

    await expect(useCase.execute({ sortBy: 'facultyName', sortDir: 'desc', page: '1', pageSize: '2' }))
      .resolves.toMatchObject({
        items: [
          { id: 'd2', facultyName: 'Mühendislik' },
          { id: 'd1', facultyName: 'Fen' },
        ],
        page: 1,
        pageSize: 2,
        total: 3,
      });
  });
});
