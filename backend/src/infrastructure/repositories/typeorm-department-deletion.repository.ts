import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IDepartmentDeletionRepository } from '../../application/ports/department-deletion.repository.port';
import { DepartmentEntity } from '../database/entities/department.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmDepartmentDeletionRepository extends IDepartmentDeletionRepository {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
  ) {
    super();
  }

  async departmentExists(id: string): Promise<boolean> {
    const department = await this.departmentRepository.findOne({ where: { id } });
    return Boolean(department);
  }

  countUsers(id: string): Promise<number> {
    return this.userRepository.count({ where: { departmentId: id } });
  }

  countInternships(id: string): Promise<number> {
    return this.internshipRepository.count({ where: { departmentId: id } });
  }

  async delete(id: string): Promise<void> {
    await this.departmentRepository.delete(id);
  }
}
