import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { ListAnnouncementsForUserUseCase } from './list-announcements-for-user.use-case';

describe('ListAnnouncementsForUserUseCase', () => {
  it('passes role, department and current time to the repository and preserves its response mapping', async () => {
    const now = new Date('2026-11-12T10:00:00.000Z');
    const expiresAt = new Date('2026-12-31T23:59:00.000Z');
    const createdAt = new Date('2026-01-01T12:00:00.000Z');
    const updatedAt = new Date('2026-02-01T12:00:00.000Z');
    const item = {
      id: 'announcement-1',
      title: 'Internship notice',
      content: 'Applications are open',
      targetRoles: [UserRole.STUDENT],
      departmentId: 'department-1',
      expiresAt,
      isActive: true,
      createdAt,
      updatedAt,
    };
    const repo = { findActiveForUser: vi.fn().mockResolvedValue([item]) };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new ListAnnouncementsForUserUseCase(repo, dates)
      .execute(UserRole.STUDENT, 'department-1');

    expect(repo.findActiveForUser).toHaveBeenCalledWith(UserRole.STUDENT, 'department-1', now);
    expect(result).toEqual([{
      id: 'announcement-1',
      title: 'Internship notice',
      content: 'Applications are open',
      targetRoles: [UserRole.STUDENT],
      departmentId: 'department-1',
      expiresAt: expiresAt.toISOString(),
      isActive: true,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    }]);
  });

  it('maps an absent expiry date to null', async () => {
    const repo = {
      findActiveForUser: vi.fn().mockResolvedValue([{
        id: 'announcement-2', title: 'Notice', content: 'Text', targetRoles: [],
        departmentId: null, expiresAt: null, isActive: false,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      }]),
    };
    const dates = { now: vi.fn().mockReturnValue(new Date('2026-01-03T00:00:00.000Z')) };

    await expect(new ListAnnouncementsForUserUseCase(repo, dates).execute(UserRole.ADMIN, null))
      .resolves.toMatchObject([{ expiresAt: null }]);
  });
});
