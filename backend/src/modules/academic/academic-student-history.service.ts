import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { UserRole } from '../../domain/value-objects/role.vo';

function safeDate(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

@Injectable()
export class AcademicStudentHistoryService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
  ) {}

  async getStudentHistory(studentId: string, departmentId: string) {
    const student = await this.userRepository.findOne({
      where: { id: studentId, departmentId, role: UserRole.STUDENT },
    });
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı veya bölümünüze ait değil', 404);
    }

    const internships = await this.internshipRepository.find({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });

    return {
      student: {
        id: student.id,
        fullName: `${student.firstName} ${student.lastName}`.trim(),
        studentNumber: student.studentNumber,
        email: student.email,
      },
      internships: internships.map((internship) => ({
        id: internship.id,
        companyName: internship.company.name,
        startDate: safeDate(internship.startDate),
        endDate: safeDate(internship.endDate),
        status: internship.status,
        academicFinalizedAt: internship.academicFinalizedAt,
        createdAt: internship.createdAt,
      })),
    };
  }
}
