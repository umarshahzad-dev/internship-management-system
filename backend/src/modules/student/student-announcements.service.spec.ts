import { describe, expect, it, vi } from 'vitest';
import { StudentAnnouncementsService } from './student-announcements.service';

function createService(student: { departmentId?: string | null } | null) {
  const userRepository = {
    findOne: vi.fn().mockResolvedValue(student),
  };
  const announcementRepository = {
    find: vi.fn().mockResolvedValue([{ id: 'announcement-1', isActive: true }]),
  };

  return {
    service: new StudentAnnouncementsService(userRepository as never, announcementRepository as never),
    userRepository,
    announcementRepository,
  };
}

describe('StudentAnnouncementsService', () => {
  it('returns department and global active announcements in descending creation order', async () => {
    const { service, announcementRepository } = createService({ departmentId: 'department-1' });

    await expect(service.getAnnouncements('student-1')).resolves.toEqual([
      { id: 'announcement-1', isActive: true },
    ]);
    expect(announcementRepository.find).toHaveBeenCalledWith({
      where: [
        { isActive: true, departmentId: 'department-1' },
        { isActive: true, departmentId: expect.anything() },
      ],
      order: { createdAt: 'DESC' },
    });
  });

  it('returns global active announcements for students without a department', async () => {
    for (const student of [null, {}, { departmentId: null }]) {
      const { service, announcementRepository } = createService(student);

      await service.getAnnouncements('student-1');

      expect(announcementRepository.find).toHaveBeenCalledWith({
        where: [{ isActive: true, departmentId: expect.anything() }],
        order: { createdAt: 'DESC' },
      });
    }
  });
});
