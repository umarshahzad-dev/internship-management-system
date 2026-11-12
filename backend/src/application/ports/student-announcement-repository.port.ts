import { UserRole } from '../../domain/value-objects/role.vo';

export interface StudentAnnouncementRecord {
  id: string;
  title: string;
  content: string;
  targetRoles: UserRole[];
  departmentId: string | null;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export abstract class IStudentAnnouncementRepository {
  abstract findDepartmentIdForStudent(studentId: string): Promise<string | null>;
  abstract findActiveForDepartment(
    departmentId: string | null,
  ): Promise<StudentAnnouncementRecord[]>;
}
