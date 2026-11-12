import { UserRole } from '../../domain/value-objects/role.vo';

export interface AcademicHistoryStudent {
  id: string;
  firstName: string;
  lastName: string;
  studentNumber: string | null;
  email: string;
}

export interface AcademicHistoryInternship {
  id: string;
  company: { name: string };
  startDate: Date | string | null;
  endDate: Date | string | null;
  status: string;
  academicFinalizedAt: Date | null;
  createdAt: Date;
}

export abstract class IAcademicStudentHistoryRepository {
  abstract findStudent(
    studentId: string,
    departmentId: string,
    role: UserRole,
  ): Promise<AcademicHistoryStudent | null>;
  abstract findInternships(studentId: string): Promise<AcademicHistoryInternship[]>;
}
