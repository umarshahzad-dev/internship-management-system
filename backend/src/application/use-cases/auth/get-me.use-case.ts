import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IUserRepository } from '../../ports/user.repository.port';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { DepartmentEntity } from '../../../infrastructure/database/entities/department.entity';

export interface GetMeInput {
  userId: string;
}

export interface GetMeResult {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  departmentId: string | null;
  departmentName: string | null;
  profilePhotoPath: string | null;
  mustChangePassword: boolean;
  phone: string | null;
  address: string | null;
}

@Injectable()
export class GetMeUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
  ) {}

  async execute(input: GetMeInput): Promise<GetMeResult | null> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) return null;

    let departmentName: string | null = null;
    if (user.departmentId) {
      const dept = await this.departmentRepository.findOne({
        where: { id: user.departmentId },
      });
      if (dept) {
        departmentName = dept.name;
      }
    }

    return {
      id: user.id,
      email: user.email.toValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.getValue(),
      departmentId: user.departmentId,
      departmentName,
      profilePhotoPath: user.profilePhotoPath,
      mustChangePassword: user.mustChangePassword,
      phone: user.phone || null,
      address: user.address || null,
    };
  }
}
