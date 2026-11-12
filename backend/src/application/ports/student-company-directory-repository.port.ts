export interface StudentCompanyDirectoryQuery {
  search?: string;
  city?: string;
  industry?: string;
  isVerified?: boolean;
  skip: number;
  take: number;
}

export interface StudentCompanyRecord {
  id: string;
  name: string;
  taxNumber: string;
  sgkNumber: string | null;
  city: string | null;
  industry: string | null;
  address: string | null;
  website: string | null;
  contactPerson: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  isVerified: boolean;
}

export abstract class IStudentCompanyDirectoryRepository {
  abstract findPage(query: StudentCompanyDirectoryQuery): Promise<{
    items: StudentCompanyRecord[];
    total: number;
  }>;
  abstract findById(id: string): Promise<StudentCompanyRecord | null>;
}
