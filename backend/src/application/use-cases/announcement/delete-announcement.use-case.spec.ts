import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Announcement } from '../../../domain/entities/announcement.entity';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { DeleteAnnouncementUseCase } from './delete-announcement.use-case';

const makeAnnouncement = (departmentId: string | null) => new Announcement(
  'announcement-1',
  'Notice',
  'Text',
  [UserRole.STUDENT],
  departmentId,
  null,
  true,
  new Date('2026-01-01T00:00:00.000Z'),
  new Date('2026-01-02T00:00:00.000Z'),
);

describe('DeleteAnnouncementUseCase', () => {
  it('deletes after lookup when the academic owns the announcement', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(makeAnnouncement('department-1')),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    await expect(new DeleteAnnouncementUseCase(repo).execute(
      'announcement-1', UserRole.ACADEMIC, 'department-1',
    )).resolves.toBeUndefined();

    expect(repo.findById).toHaveBeenCalledWith('announcement-1');
    expect(repo.delete).toHaveBeenCalledWith('announcement-1');
    expect(repo.findById.mock.invocationCallOrder[0])
      .toBeLessThan(repo.delete.mock.invocationCallOrder[0]);
  });

  it('rejects academic deletion of global or other-department notices', async () => {
    for (const departmentId of [null, 'department-2']) {
      const repo = {
        findById: vi.fn().mockResolvedValue(makeAnnouncement(departmentId)),
        delete: vi.fn(),
      };

      await expect(new DeleteAnnouncementUseCase(repo).execute(
        'announcement-1', UserRole.ACADEMIC, 'department-1',
      )).rejects.toMatchObject(new DomainException(
        'FORBIDDEN',
        'You may only delete your department announcements',
        403,
      ));

      expect(repo.delete).not.toHaveBeenCalled();
    }
  });

  it('preserves the not-found error without attempting deletion', async () => {
    const repo = { findById: vi.fn().mockResolvedValue(null), delete: vi.fn() };

    await expect(new DeleteAnnouncementUseCase(repo).execute('missing'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Announcement not found', 404));

    expect(repo.delete).not.toHaveBeenCalled();
  });
});
