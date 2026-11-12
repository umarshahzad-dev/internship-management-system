import { Injectable } from '@nestjs/common';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IAcademicStudentHistoryRepository } from '../../application/ports/academic-student-history-repository.port';
import { UserRole } from '../../domain/value-objects/role.vo';

function safeDate(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

@Injectable()
export class AcademicStudentHistoryService {
  constructor(
    private readonly historyRepository: IAcademicStudentHistoryRepository,
  ) {}

  async getStudentHistory(studentId: string, departmentId: string) {
    const student = await this.historyRepository.findStudent(
      studentId,
      departmentId,
      UserRole.STUDENT,
    );
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı veya bölümünüze ait değil', 404);
    }

    const internships = await this.historyRepository.findInternships(studentId);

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
