import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Announcement } from '../../../domain/entities/announcement.entity';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { UpdateAnnouncementUseCase } from './update-announcement.use-case';

const currentAnnouncement = () => new Announcement(
  'announcement-1',
  'Existing title',
  'Existing content',
  [UserRole.STUDENT],
  'department-1',
  new Date('2026-12-01T00:00:00.000Z'),
  true,
  new Date('2026-01-01T00:00:00.000Z'),
  new Date('2026-01-02T00:00:00.000Z'),
);

describe('UpdateAnnouncementUseCase', () => {
  it('preserves omitted fields, permits explicit null expiry, and updates time', async () => {
    const current = currentAnnouncement();
    const now = new Date('2026-11-12T10:00:00.000Z');
    const repo = {
      findById: vi.fn().mockResolvedValue(current),
      update: vi.fn().mockImplementation(async (announcement) => announcement),
    };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new UpdateAnnouncementUseCase(repo, dates).execute(
      'announcement-1',
      { title: 'Updated title', expiresAt: null },
      UserRole.ACADEMIC,
      'department-1',
    );

    const updated = repo.update.mock.calls[0][0] as Announcement;
    expect(repo.findById).toHaveBeenCalledWith('announcement-1');
    expect(updated.id).toBe(current.id);
    expect(updated.title).toBe('Updated title');
    expect(updated.content).toBe(current.content);
    expect(updated.targetRoles).toEqual(current.targetRoles);
    expect(updated.departmentId).toBe(current.departmentId);
    expect(updated.expiresAt).toBeNull();
    expect(updated.isActive).toBe(current.isActive);
    expect(updated.createdAt).toBe(current.createdAt);
    expect(updated.updatedAt).toBe(now);
    expect(result).toBe(updated);
  });

  it.each([
    { callerDepartmentId: null, requestedDepartmentId: undefined },
    { callerDepartmentId: 'department-2', requestedDepartmentId: undefined },
    { callerDepartmentId: 'department-1', requestedDepartmentId: 'department-2' },
  ])('rejects academic updates outside caller department scope', async ({ callerDepartmentId, requestedDepartmentId }) => {
    const repo = { findById: vi.fn().mockResolvedValue(currentAnnouncement()), update: vi.fn() };
    const dates = { now: vi.fn() };

    await expect(new UpdateAnnouncementUseCase(repo, dates).execute(
      'announcement-1',
      { departmentId: requestedDepartmentId },
      UserRole.ACADEMIC,
      callerDepartmentId,
    )).rejects.toMatchObject(new DomainException(
      'FORBIDDEN',
      'You may only edit your department announcements',
      403,
    ));

    expect(dates.now).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('preserves the not-found error without reading the clock or writing', async () => {
    const repo = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const dates = { now: vi.fn() };

    await expect(new UpdateAnnouncementUseCase(repo, dates).execute('missing', {}))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Announcement not found', 404));

    expect(dates.now).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
  });
});
