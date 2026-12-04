import { IUserRepository } from '../../ports/user.repository.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';

export interface GetUserInput {
  userId: string;
  currentUserId: string;
  currentUserRole: string;
}

export interface GetUserPhotoInput extends GetUserInput {
  currentUserDepartmentId: string | null;
}

export class GetUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(input: GetUserInput) {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new DomainException('NOT_FOUND', 'User not found');
    }

    // Users can view themselves; only admin can view others
    if (
      input.currentUserRole !== 'ADMIN' &&
      input.currentUserId !== input.userId
    ) {
      throw new DomainException('FORBIDDEN', 'Insufficient permissions');
    }

    return {
      id: user.id,
      email: user.email.toValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.getValue(),
      departmentId: user.departmentId,
      studentNumber: user.studentNumber,
      tcKimlik: user.tcKimlik,
      isActive: user.isActive,
      profilePhotoPath: user.profilePhotoPath, // <-- added
    };
  }

  async executeForPhoto(
    input: GetUserPhotoInput,
  ): Promise<{ profilePhotoPath: string | null }> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new DomainException('NOT_FOUND', 'User not found');
    }

    const isSelf = input.currentUserId === input.userId;
    const isAdmin = input.currentUserRole === UserRole.ADMIN;
    const isDepartmentStaffViewingStudent =
      (input.currentUserRole === UserRole.ACADEMIC ||
        input.currentUserRole === UserRole.ADMINISTRATIVE) &&
      user.role.getValue() === UserRole.STUDENT &&
      Boolean(input.currentUserDepartmentId) &&
      user.departmentId === input.currentUserDepartmentId;

    if (!isSelf && !isAdmin && !isDepartmentStaffViewingStudent) {
      throw new DomainException('FORBIDDEN', 'Insufficient permissions');
    }

    return {
      profilePhotoPath: user.profilePhotoPath,
    };
  }
}
