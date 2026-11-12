import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { ListAnnouncementsForAdminUseCase } from './list-announcements-for-admin.use-case';

const announcement = (id: string, title: string, departmentId: string | null, createdAt: string) => ({
  id,
  title,
  content: `${title} content`,
  targetRoles: [UserRole.STUDENT],
  departmentId,
  expiresAt: null,
  isActive: true,
  createdAt: new Date(createdAt),
  updatedAt: new Date(createdAt),
});

describe('ListAnnouncementsForAdminUseCase', () => {
  it('scopes academics to global and own-department notices before search/sort/pagination', async () => {
    const repo = {
      findAll: vi.fn().mockResolvedValue([
        announcement('other', 'İnternship other department', 'department-2', '2026-01-01T00:00:00.000Z'),
        announcement('own-b', 'İnternship Beta', 'department-1', '2026-02-01T00:00:00.000Z'),
        announcement('global', 'İnternship Alpha', null, '2026-03-01T00:00:00.000Z'),
        announcement('own-a', 'İnternship Alpha', 'department-1', '2026-04-01T00:00:00.000Z'),
      ]),
    };

    const result = await new ListAnnouncementsForAdminUseCase(repo).execute(
      UserRole.ACADEMIC,
      'department-1',
      { search: 'İNTERNSHİP', sortBy: 'title', sortDir: 'asc', page: '1', pageSize: '1' },
    );

    expect(repo.findAll).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ page: 1, pageSize: 1, total: 3 });
    expect(result.items.map((item) => item.id)).toEqual(['global']);
    expect(result.items[0]).toMatchObject({
      departmentId: null,
      targetRoles: [UserRole.STUDENT],
      expiresAt: null,
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    });
  });

  it('keeps all announcements visible to admin and sorts by creation time descending by default', async () => {
    const repo = {
      findAll: vi.fn().mockResolvedValue([
        announcement('older', 'Older', 'department-2', '2026-01-01T00:00:00.000Z'),
        announcement('newer', 'Newer', 'department-1', '2026-02-01T00:00:00.000Z'),
      ]),
    };

    const result = await new ListAnnouncementsForAdminUseCase(repo).execute();

    expect(result.items.map((item) => item.id)).toEqual(['newer', 'older']);
    expect(result.total).toBe(2);
  });
});
