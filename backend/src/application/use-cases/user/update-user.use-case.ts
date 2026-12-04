import { User } from '../../../domain/entities/user.entity';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { isValidTcKimlik } from '../../../domain/policies/tc-kimlik.validator';
import { IUserRepository } from '../../ports/user.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { IDepartmentRepository } from '../../ports/department.repository.port';

export interface UpdateUserInput {
  userId: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
  isActive?: boolean;
  studentNumber?: string | null;
  departmentId?: string | null;
  tcKimlik?: string | null;
  phone?: string | null;
  address?: string | null;
}

export interface UpdateUserResult {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  departmentId: string | null;
  studentNumber: string | null;
  tcKimlik: string | null;
  isActive: boolean;
  phone?: string | null;
  address?: string | null;
}

export class UpdateUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly dateProvider: IDateProvider,
    private readonly departmentRepository?: IDepartmentRepository,
  ) {}

  async execute(input: UpdateUserInput): Promise<UpdateUserResult> {
    const existing = await this.userRepository.findById(input.userId);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'User not found');
    }

    const now = this.dateProvider.now();
    const role = input.role ? new Role(input.role) : existing.role;
    const firstName = input.firstName ?? existing.firstName;
    const lastName = input.lastName ?? existing.lastName;
    const isActive = input.isActive ?? existing.isActive;
    let studentNumber =
      input.studentNumber !== undefined
        ? input.studentNumber
        : existing.studentNumber;
    let departmentId =
      input.departmentId !== undefined ? input.departmentId : existing.departmentId;
    if (role.getValue() === UserRole.ADMIN) {
      if (input.role && input.role !== existing.role.getValue()) {
        // Admin accounts never retain student or department scope.
        studentNumber = null;
        departmentId = null;
      }
    } else if (!departmentId) {
      throw new DomainException('VALIDATION_ERROR', 'Department is required for this role');
    }
    if (role.getValue() === UserRole.STUDENT && !studentNumber) {
      throw new DomainException('VALIDATION_ERROR', 'Student number is required for students');
    }
    if (departmentId) {
      const department = await this.departmentRepository?.findById(departmentId);
      if (!department) {
        throw new DomainException('VALIDATION_ERROR', 'Department not found');
      }
    }

    let tcKimlik = existing.tcKimlik;
    if (input.tcKimlik !== undefined) {
      const normalizedTc = input.tcKimlik ? input.tcKimlik.trim() : null;
      if (role.getValue() === UserRole.STUDENT && !normalizedTc) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Öğrenciler için T.C. Kimlik Numarası zorunludur',
        );
      }
      if (normalizedTc && !isValidTcKimlik(normalizedTc)) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Geçersiz T.C. Kimlik Numarası',
        );
      }
      tcKimlik = normalizedTc;
    }

    const phone = input.phone !== undefined ? input.phone : existing.phone;
    const address = input.address !== undefined ? input.address : existing.address;

    const updatedUser = User.update(existing, {
      departmentId,
      role,
      firstName,
      lastName,
      studentNumber,
      tcKimlik,
      isActive,
      phone,
      address,
      updatedAt: now,
    });

    const savedUser = await this.userRepository.update(updatedUser);

    return {
      id: savedUser.id,
      email: savedUser.email.toValue(),
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      role: savedUser.role.getValue(),
      departmentId: savedUser.departmentId,
      studentNumber: savedUser.studentNumber,
      tcKimlik: savedUser.tcKimlik,
      isActive: savedUser.isActive,
      phone: savedUser.phone,
      address: savedUser.address,
    };
  }
}
