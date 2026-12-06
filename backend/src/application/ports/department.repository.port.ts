import { Department } from '../../domain/entities/department.entity';

export interface DepartmentPageParams {
  search?: string;
  sortBy?: string;
  sortDir?: string;
  skip: number;
  take: number;
}

export abstract class IDepartmentRepository {
  abstract findById(id: string): Promise<Department | null>;
  abstract findByName(name: string): Promise<Department | null>;
  abstract findAll(): Promise<Department[]>;
  abstract create(department: Department): Promise<Department>;
  abstract update(department: Department): Promise<Department>;
  findPage?(
    params: DepartmentPageParams,
  ): Promise<{ items: Department[]; total: number }>;
}
