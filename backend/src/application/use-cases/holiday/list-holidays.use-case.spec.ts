import { describe, expect, it, vi } from 'vitest';
import { ListHolidaysUseCase } from './list-holidays.use-case';

const holidays = [
  { id: 'h-1', departmentId: 'department-1', holidayDate: new Date('2026-06-10T00:00:00.000Z'), name: 'İzin günü' },
  { id: 'h-2', departmentId: null, holidayDate: new Date('2026-01-01T00:00:00.000Z'), name: 'Yeni yıl' },
  { id: 'h-3', departmentId: 'department-2', holidayDate: new Date('2025-06-10T00:00:00.000Z'), name: 'Other' },
];

describe('ListHolidaysUseCase', () => {
  it('uses department query when scoped and preserves date mapping/filter/sort behavior', async () => {
    const repository = {
      findByDepartment: vi.fn().mockResolvedValue(holidays),
      findAll: vi.fn(),
    };

    const result = await new ListHolidaysUseCase(repository).execute('department-1', {
      search: 'İZİN', year: '2026', sortDir: 'asc',
    });

    expect(repository.findByDepartment).toHaveBeenCalledWith('department-1');
    expect(repository.findAll).not.toHaveBeenCalled();
    expect(result).toEqual([{
      id: 'h-1', departmentId: 'department-1', holidayDate: '2026-06-10', name: 'İzin günü',
    }]);
  });

  it('uses all-record query without department and sorts descending unless exact asc is requested', async () => {
    const repository = {
      findByDepartment: vi.fn(),
      findAll: vi.fn().mockResolvedValue(holidays),
    };

    const result = await new ListHolidaysUseCase(repository).execute(undefined, { year: '2026' });

    expect(repository.findAll).toHaveBeenCalledOnce();
    expect(repository.findByDepartment).not.toHaveBeenCalled();
    expect(result.map((item) => item.id)).toEqual(['h-1', 'h-2']);
  });

  it('returns empty results when search does not match', async () => {
    const repository = { findByDepartment: vi.fn(), findAll: vi.fn().mockResolvedValue(holidays) };

    await expect(new ListHolidaysUseCase(repository).execute(undefined, { search: 'missing' }))
      .resolves.toEqual([]);
  });
});
