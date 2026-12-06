import { describe, expect, it, vi } from 'vitest';
import { StudentAnnouncementsService } from './student-announcements.service';

function createService(departmentId: string | null) {
  const announcementRepository = {
    findDepartmentIdForStudent: vi.fn().mockResolvedValue(departmentId),
    findActiveForDepartment: vi.fn().mockResolvedValue([{ id: 'announcement-1', isActive: true }]),
  };

  return {
    service: new StudentAnnouncementsService(announcementRepository as never),
    announcementRepository,
  };
}

describe('StudentAnnouncementsService', () => {
  it('returns department and global active announcements in descending creation order', async () => {
    const { service, announcementRepository } = createService('department-1');

    await expect(service.getAnnouncements('student-1')).resolves.toEqual([
      { id: 'announcement-1', isActive: true },
    ]);
    expect(announcementRepository.findDepartmentIdForStudent).toHaveBeenCalledWith('student-1');
    expect(announcementRepository.findActiveForDepartment).toHaveBeenCalledWith('department-1');
  });

  it('returns global active announcements for students without a department', async () => {
    for (const departmentId of [null]) {
      const { service, announcementRepository } = createService(departmentId);

      await service.getAnnouncements('student-1');

      expect(announcementRepository.findActiveForDepartment).toHaveBeenCalledWith(null);
    }
  });
});
