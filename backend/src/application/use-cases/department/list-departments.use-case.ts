import { IDepartmentRepository } from '../../ports/department.repository.port';
import { Department } from '../../../domain/entities/department.entity';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';

export interface DepartmentListItem {
  id: string;
  name: string;
  facultyName: string;
  minInternshipDays: number;
  maxInternshipDays: number;
  createdAt: string;
  updatedAt: string;
}

export class ListDepartmentsUseCase {
  constructor(private readonly departmentRepository: IDepartmentRepository) {}

  private mapItem(dept: Department): DepartmentListItem {
    return {
      id: dept.id,
      name: dept.name,
      facultyName: dept.facultyName,
      minInternshipDays: dept.minInternshipDays ?? 20,
      maxInternshipDays: dept.maxInternshipDays ?? 60,
      createdAt: dept.createdAt.toISOString(),
      updatedAt: dept.updatedAt.toISOString(),
    };
  }

  async execute(
    options: {
      search?: string;
      page?: string;
      pageSize?: string;
      sortBy?: string;
      sortDir?: string;
    } = {},
  ): Promise<PaginatedResult<DepartmentListItem>> {
    if (this.departmentRepository.findPage) {
      const { page, pageSize, skip, take } = parsePaginationParams(
        options.page,
        options.pageSize,
      );
      const result = await this.departmentRepository.findPage({
        search: options.search,
        sortBy: options.sortBy,
        sortDir: options.sortDir,
        skip,
        take,
      });
      return {
        items: result.items.map((dept) => this.mapItem(dept)),
        total: result.total,
        page,
        pageSize,
      };
    }

    const departments = await this.departmentRepository.findAll();
    const items = departments
      .map((dept) => this.mapItem(dept))
      .filter(
        (dept) =>
          !options.search ||
          `${dept.name} ${dept.facultyName}`
            .toLocaleLowerCase('tr-TR')
            .includes(options.search.toLocaleLowerCase('tr-TR')),
      );
    const sorted = [...items].sort((a, b) => {
      const key = options.sortBy === 'facultyName' ? 'facultyName' : 'name';
      const result = String(a[key]).localeCompare(String(b[key]), 'tr-TR');
      return options.sortDir === 'desc' ? -result : result;
    });
    return paginate(sorted, options.page, options.pageSize);
  }
}
