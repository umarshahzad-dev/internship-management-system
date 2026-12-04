import { describe, expect, it, vi } from 'vitest';
import { Email } from '../../../domain/value-objects/email.vo';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { User } from '../../../domain/entities/user.entity';
import { IDateProvider } from '../../ports/date-provider.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { UploadedFileInput } from '../../types/uploaded-file.input';
import { GetUserUseCase } from './get-user.use-case';
import { ListUsersUseCase } from './list-users.use-case';
import { UpdateUserUseCase } from './update-user.use-case';
import { UploadProfilePhotoUseCase } from './upload-profile-photo.use-case';

function makeUser(): User {
  const now = new Date('2026-11-11T09:00:00.000Z');
  return new User(
    'user-1',
    'department-1',
    new Email('ada@example.edu'),
    'password-hash',
    new Role(UserRole.STUDENT),
    'Ada',
    'Lovelace',
    'student-1',
    null,
    true,
    null,
    now,
    now,
    false,
    null,
  );
}

describe('User application boundary use cases', () => {
  it('lists users using the existing filtered and paginated projection', async () => {
    const userRepository = { findAll: vi.fn().mockResolvedValue([makeUser()]) };

    const result = await new ListUsersUseCase(
      userRepository as unknown as IUserRepository,
    ).execute({ search: 'ada', page: 1, pageSize: 10 });

    expect(userRepository.findAll).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 10 });
    expect(result.items[0]).toMatchObject({
      id: 'user-1',
      email: 'ada@example.edu',
      firstName: 'Ada',
      role: UserRole.STUDENT,
    });
  });

  it('returns the requested user projection after access checks', async () => {
    const userRepository = { findById: vi.fn().mockResolvedValue(makeUser()) };

    const result = await new GetUserUseCase(
      userRepository as unknown as IUserRepository,
    ).execute({
      userId: 'user-1',
      currentUserId: 'user-1',
      currentUserRole: UserRole.STUDENT,
    });

    expect(result).toMatchObject({ id: 'user-1', email: 'ada@example.edu' });
  });

  it('enforces self, admin, and same-department student rules for profile photos', async () => {
    const studentWithPhoto = new User(
      'user-1',
      'department-1',
      new Email('ada@example.edu'),
      'password-hash',
      new Role(UserRole.STUDENT),
      'Ada',
      'Lovelace',
      'student-1',
      'profile-photos/ada.png',
      true,
      null,
      new Date('2026-11-11T09:00:00.000Z'),
      new Date('2026-11-11T09:00:00.000Z'),
      false,
      null,
    );
    const useCase = new GetUserUseCase(
      { findById: vi.fn().mockResolvedValue(studentWithPhoto) } as unknown as IUserRepository,
    );

    await expect(useCase.executeForPhoto({
      userId: 'user-1',
      currentUserId: 'user-1',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'department-1',
    })).resolves.toEqual({ profilePhotoPath: 'profile-photos/ada.png' });

    await expect(useCase.executeForPhoto({
      userId: 'user-1',
      currentUserId: 'academic-1',
      currentUserRole: UserRole.ACADEMIC,
      currentUserDepartmentId: 'department-1',
    })).resolves.toEqual({ profilePhotoPath: 'profile-photos/ada.png' });

    await expect(useCase.executeForPhoto({
      userId: 'user-1',
      currentUserId: 'admin-1',
      currentUserRole: UserRole.ADMIN,
      currentUserDepartmentId: null,
    })).resolves.toEqual({ profilePhotoPath: 'profile-photos/ada.png' });

    await expect(useCase.executeForPhoto({
      userId: 'user-1',
      currentUserId: 'student-other',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    await expect(useCase.executeForPhoto({
      userId: 'user-1',
      currentUserId: 'academic-2',
      currentUserRole: UserRole.ACADEMIC,
      currentUserDepartmentId: 'department-2',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('updates a user with the existing department validation dependency and preserves omitted PII flags', async () => {
    const existing = new User(
      'user-1',
      'department-1',
      new Email('ada@example.edu'),
      'password-hash',
      new Role(UserRole.STUDENT),
      'Ada',
      'Lovelace',
      'student-1',
      'profile-photos/ada.png',
      true,
      null,
      new Date('2026-11-11T09:00:00.000Z'),
      new Date('2026-11-11T09:00:00.000Z'),
      true,
      '12345678901',
      '05551112233',
      'Konya',
    );
    const userRepository = {
      findById: vi.fn().mockResolvedValue(existing),
      update: vi.fn(async (user: User) => user),
    };
    const dateProvider = { now: vi.fn(() => new Date('2026-11-12T09:00:00.000Z')) };
    const departmentRepository = { findById: vi.fn().mockResolvedValue({ id: 'department-1' }) };

    const result = await new UpdateUserUseCase(
      userRepository as unknown as IUserRepository,
      dateProvider as IDateProvider,
      departmentRepository as unknown as IDepartmentRepository,
    ).execute({ userId: 'user-1', firstName: 'Augusta' });

    expect(departmentRepository.findById).toHaveBeenCalledWith('department-1');
    expect(userRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      id: 'user-1',
      firstName: 'Augusta',
      mustChangePassword: true,
      tcKimlik: '12345678901',
      phone: '05551112233',
      address: 'Konya',
      profilePhotoPath: 'profile-photos/ada.png',
    }));
    expect(result.firstName).toBe('Augusta');
  });

  it('stores a profile photo using the same bytes, bucket, and extension', async () => {
    const user = makeUser();
    const userRepository = {
      findById: vi.fn().mockResolvedValue(user),
      update: vi.fn().mockResolvedValue(user),
    };
    const fileStorage = { save: vi.fn().mockResolvedValue('profile-photos/photo.jpg') };
    const file: UploadedFileInput = {
      originalname: 'portrait.JPG',
      mimetype: 'image/jpeg',
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
    };

    const result = await new UploadProfilePhotoUseCase(
      userRepository as unknown as IUserRepository,
      fileStorage as unknown as IFileStorage,
    ).execute('user-1', file);

    expect(fileStorage.save).toHaveBeenCalledWith(
      file.buffer,
      'profile-photos',
      expect.stringMatching(/\.jpg$/),
    );
    expect(userRepository.update).toHaveBeenCalledOnce();
    expect(result).toEqual({ profilePhotoPath: 'profile-photos/photo.jpg' });
  });
});
