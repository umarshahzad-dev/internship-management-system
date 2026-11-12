import { UserRole } from '../../domain/value-objects/role.vo';

export interface UserProfileRecord {
  id: string;
  departmentId: string | null;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  studentNumber: string | null;
  phone: string | null;
  address: string | null;
  tcKimlik: string | null;
  profilePhotoPath: string | null;
  department?: {
    name: string;
    facultyName: string;
    minInternshipDays: number;
    maxInternshipDays: number;
  } | null;
}

export abstract class IUserProfileRepository {
  abstract findById(id: string): Promise<UserProfileRecord | null>;
  abstract findByIdWithDepartment(id: string): Promise<UserProfileRecord | null>;
  abstract save(profile: UserProfileRecord): Promise<void>;
}
