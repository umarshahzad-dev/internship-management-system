import { describe, expect, it, vi } from 'vitest';
import { StudentProfileService } from './student-profile.service';

function createService(user: Record<string, any> | null) {
  const userRepository = {
    findOne: vi.fn().mockResolvedValue(user),
    save: vi.fn().mockImplementation(async (savedUser) => savedUser),
  };
  return {
    service: new StudentProfileService(userRepository as never),
    userRepository,
  };
}

describe('StudentProfileService', () => {
  it('returns the existing student projection and fallback values', async () => {
    const { service, userRepository } = createService({
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      studentNumber: null,
      email: 'ada@example.edu',
      phone: null,
      address: null,
      tcKimlik: null,
      profilePhotoPath: '',
      department: null,
    });

    await expect(service.getProfile('student-1')).resolves.toEqual({
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      fullName: 'Ada Lovelace',
      studentNumber: 'N/A',
      department: 'Belirtilmedi',
      faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi',
      minInternshipDays: 20,
      maxInternshipDays: 60,
      email: 'ada@example.edu',
      phone: null,
      address: null,
      tcKimlik: 'Belirtilmedi',
      profilePhotoPath: null,
    });
    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'student-1' },
      relations: { department: true },
    });
  });

  it('preserves department-specific internship limits and contact fields', async () => {
    const user = {
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      studentNumber: '2026001',
      email: 'ada@example.edu',
      phone: '+90 555 123 45 67',
      address: 'Konya',
      tcKimlik: '12345678901',
      profilePhotoPath: 'users/student-1/photo.png',
      department: {
        name: 'Computer Engineering',
        facultyName: 'Engineering Faculty',
        minInternshipDays: 30,
        maxInternshipDays: 45,
      },
    };
    const { service } = createService(user);

    await expect(service.getProfile('student-1')).resolves.toMatchObject({
      studentNumber: '2026001',
      department: 'Computer Engineering',
      faculty: 'Engineering Faculty',
      minInternshipDays: 30,
      maxInternshipDays: 45,
      phone: '+90 555 123 45 67',
      address: 'Konya',
      tcKimlik: '12345678901',
      profilePhotoPath: 'users/student-1/photo.png',
    });
  });

  it('assigns supplied fields unchanged, saves, and returns the refreshed profile', async () => {
    const user = {
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      studentNumber: '2026001',
      email: 'ada@example.edu',
      phone: 'old phone',
      address: 'old address',
      tcKimlik: '12345678901',
      profilePhotoPath: null,
      department: null,
    };
    const { service, userRepository } = createService(user);

    await expect(service.updateProfile('student-1', {
      phone: '  +90 555 000 00 00  ',
      address: '  New address  ',
    })).resolves.toMatchObject({
      phone: '  +90 555 000 00 00  ',
      address: '  New address  ',
    });

    expect(user.phone).toBe('  +90 555 000 00 00  ');
    expect(user.address).toBe('  New address  ');
    expect(userRepository.save).toHaveBeenCalledWith(user);
    expect(userRepository.findOne).toHaveBeenNthCalledWith(1, { where: { id: 'student-1' } });
    expect(userRepository.findOne).toHaveBeenNthCalledWith(2, {
      where: { id: 'student-1' },
      relations: { department: true },
    });
  });

  it('returns the existing not-found error when the student is absent', async () => {
    const { service } = createService(null);

    await expect(service.getProfile('missing-student')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'Kullanıcı bulunamadı',
    });
  });
});
