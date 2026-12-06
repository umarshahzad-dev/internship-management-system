import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AcademicHistoryInternship,
  AcademicHistoryStudent,
  IAcademicStudentHistoryRepository,
} from '../../application/ports/academic-student-history-repository.port';
import { UserRole } from '../../domain/value-objects/role.vo';
import { InternshipEntity } from '../database/entities/internship.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmAcademicStudentHistoryRepository implements IAcademicStudentHistoryRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(InternshipEntity)
    private readonly internships: Repository<InternshipEntity>,
  ) {}

  findStudent(
    studentId: string,
    departmentId: string,
    role: UserRole,
  ): Promise<AcademicHistoryStudent | null> {
    return this.users.findOne({ where: { id: studentId, departmentId, role } });
  }

  findInternships(studentId: string): Promise<AcademicHistoryInternship[]> {
    return this.internships.find({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  }
}
