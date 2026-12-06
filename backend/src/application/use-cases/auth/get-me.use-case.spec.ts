import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { GetMeUseCase } from './get-me.use-case';

const createUser = (departmentId: string | null) => ({
  id: 'user-1',
  email: { toValue: () => 'user@example.com' },
  firstName: 'Example',
  lastName: 'User',
  role: { getValue: () => UserRole.ACADEMIC },
  departmentId,
  profilePhotoPath: null,
  mustChangePassword: false,
  phone: '',
  address: null,
});

describe('GetMeUseCase', () => {
  it('returns null without looking up a department when the user is missing', async () => {
    const userRepository = { findById: vi.fn().mockResolvedValue(null) };
    const departmentNameReader = { findNameById: vi.fn() };
    const useCase = new GetMeUseCase(userRepository as never, departmentNameReader);

    await expect(useCase.execute({ userId: 'missing-user' })).resolves.toBeNull();

    expect(departmentNameReader.findNameById).not.toHaveBeenCalled();
  });

  it('returns the same profile fields and looks up the raw department name by id', async () => {
    const userRepository = { findById: vi.fn().mockResolvedValue(createUser('department-1')) };
    const departmentNameReader = {
      findNameById: vi.fn().mockResolvedValue({ name: '  Faculty Department  ' }),
    };
    const useCase = new GetMeUseCase(userRepository as never, departmentNameReader);

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toEqual({
      id: 'user-1',
      email: 'user@example.com',
      firstName: 'Example',
      lastName: 'User',
      role: UserRole.ACADEMIC,
      departmentId: 'department-1',
      departmentName: '  Faculty Department  ',
      profilePhotoPath: null,
      mustChangePassword: false,
      phone: null,
      address: null,
    });
    expect(departmentNameReader.findNameById).toHaveBeenCalledWith('department-1');
  });

  it('keeps departmentName null when the user has no department or the department is missing', async () => {
    const userRepository = { findById: vi.fn().mockResolvedValue(createUser('department-404')) };
    const departmentNameReader = { findNameById: vi.fn().mockResolvedValue(null) };
    const useCase = new GetMeUseCase(userRepository as never, departmentNameReader);

    const result = await useCase.execute({ userId: 'user-1' });

    expect(result?.departmentName).toBeNull();

    userRepository.findById.mockResolvedValue(createUser(null));
    await expect(useCase.execute({ userId: 'user-1' })).resolves.toMatchObject({
      departmentId: null,
      departmentName: null,
    });
    expect(departmentNameReader.findNameById).toHaveBeenCalledOnce();
  });
});
