import { IHolidayRepository } from '../../ports/holiday.repository.port';
import { Holiday } from '../../../domain/entities/holiday.entity';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';

export interface HolidayListItem {
  id: string;
  departmentId: string | null;
  holidayDate: string;
  name: string;
}

export class ListHolidaysUseCase {
  constructor(private readonly holidayRepository: IHolidayRepository) {}

  private mapItem(holiday: Holiday): HolidayListItem {
    return {
      id: holiday.id,
      departmentId: holiday.departmentId,
      holidayDate: holiday.holidayDate.toISOString().slice(0, 10),
      name: holiday.name,
    };
  }

  async execute(
    departmentId?: string,
    filters: { search?: string; year?: string; sortDir?: string } = {},
  ): Promise<HolidayListItem[]> {
    const holidays = departmentId
      ? await this.holidayRepository.findByDepartment(departmentId)
      : await this.holidayRepository.findAll();

    const items = holidays.map((holiday) => this.mapItem(holiday));
    const filtered = items.filter(
      (item) =>
        (!filters.search ||
          item.name
            .toLocaleLowerCase('tr-TR')
            .includes(filters.search.toLocaleLowerCase('tr-TR'))) &&
        (!filters.year || item.holidayDate.startsWith(filters.year)),
    );
    return filtered.sort((a, b) =>
      filters.sortDir === 'asc'
        ? a.holidayDate.localeCompare(b.holidayDate)
        : b.holidayDate.localeCompare(a.holidayDate),
    );
  }

  async executePaginated(
    departmentId?: string,
    options: {
      search?: string;
      year?: string;
      sortDir?: string;
      page?: string;
      pageSize?: string;
    } = {},
  ): Promise<PaginatedResult<HolidayListItem>> {
    if (this.holidayRepository.findPage) {
      const { page, pageSize, skip, take } = parsePaginationParams(
        options.page,
        options.pageSize,
      );
      const result = await this.holidayRepository.findPage({
        departmentId,
        search: options.search,
        year: options.year,
        sortDir: options.sortDir,
        skip,
        take,
      });
      return {
        items: result.items.map((holiday) => this.mapItem(holiday)),
        total: result.total,
        page,
        pageSize,
      };
    }

    return paginate(
      await this.execute(departmentId, {
        search: options.search,
        year: options.year,
        sortDir: options.sortDir,
      }),
      options.page,
      options.pageSize,
    );
  }
}
