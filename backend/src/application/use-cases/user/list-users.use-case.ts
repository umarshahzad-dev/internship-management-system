import { IUserRepository } from '../../ports/user.repository.port';
import { User } from '../../../domain/entities/user.entity';
import { parsePaginationParams } from '../../../common/pagination/paginate';

export class ListUsersUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  private mapUser(user: User) {
    return {
      id: user.id,
      email: user.email.toValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.getValue(),
      departmentId: user.departmentId,
      studentNumber: user.studentNumber,
      tcKimlik: user.tcKimlik,
      isActive: user.isActive,
      profilePhotoPath: user.profilePhotoPath,
    };
  }

  async execute(filters: {
    search?: string;
    role?: string;
    departmentId?: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortDir?: string;
  } = {}) {
    const { page, pageSize, skip, take } = parsePaginationParams(
      filters.page,
      filters.pageSize,
    );

    if (this.userRepository.findPage) {
      const result = await this.userRepository.findPage({
        search: filters.search,
        role: filters.role,
        departmentId: filters.departmentId,
        sortBy: filters.sortBy,
        sortDir: filters.sortDir,
        skip,
        take,
      });
      return {
        items: result.items.map((user) => this.mapUser(user)),
        total: result.total,
        page,
        pageSize,
      };
    }

    const users = await this.userRepository.findAll();
    const search = filters.search?.toLocaleLowerCase('tr-TR');
    const filtered = users.filter(
      (user) =>
        (!search ||
          `${user.firstName} ${user.lastName} ${user.email.toValue()}`
            .toLocaleLowerCase('tr-TR')
            .includes(search)) &&
        (!filters.role || user.role.getValue() === filters.role) &&
        (!filters.departmentId || user.departmentId === filters.departmentId),
    );
    const sortBy =
      filters.sortBy === 'email'
        ? 'email'
        : filters.sortBy === 'firstName'
          ? 'firstName'
          : 'lastName';
    filtered.sort((a, b) => {
      const left = sortBy === 'email' ? a.email.toValue() : a[sortBy];
      const right = sortBy === 'email' ? b.email.toValue() : b[sortBy];
      const result = String(left).localeCompare(String(right), 'tr');
      return filters.sortDir === 'desc' ? -result : result;
    });
    const items = filtered.slice(skip, skip + take).map((user) => this.mapUser(user));
    return { items, total: filtered.length, page, pageSize };
  }
}
