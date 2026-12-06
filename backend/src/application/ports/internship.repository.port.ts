import { Internship } from '../../domain/entities/internship.entity';

export interface InternshipProjectedRow {
  internship: Internship;
  studentName: string;
  studentNumber: string | null;
  companyName: string;
}

export abstract class IInternshipRepository {
  abstract findById(id: string): Promise<Internship | null>;
  abstract findAllByStudent(studentId: string): Promise<Internship[]>;
  abstract findAllByDepartment(departmentId: string): Promise<Internship[]>;
  abstract findActiveByStudent(studentId: string): Promise<Internship[]>;
  abstract create(internship: Internship): Promise<Internship>;
  abstract update(internship: Internship): Promise<Internship>;
  abstract findAllWithProjection(filter: {
    studentId?: string;
    departmentId?: string;
  }): Promise<InternshipProjectedRow[]>;
  findPageWithProjection?(filter: {
    studentId?: string;
    departmentId?: string;
    skip: number;
    take: number;
  }): Promise<{ items: InternshipProjectedRow[]; total: number }>;
}
