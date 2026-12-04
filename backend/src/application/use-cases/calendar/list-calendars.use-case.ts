import { IAcademicCalendarRepository } from '../../ports/academic-calendar.repository.port';
import { mapCalendarResult } from '../../mappers/calendar-result.mapper';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';

export interface CalendarListItem {
  id: string;
  termName: string;
  applicationStart: string;
  applicationEnd: string;
  internshipStart: string;
  internshipEnd: string;
}

export class ListCalendarsUseCase {
  constructor(
    private readonly calendarRepository: IAcademicCalendarRepository,
  ) {}

  async execute(
    filters: { search?: string; year?: string; sortDir?: string } = {},
  ): Promise<CalendarListItem[]> {
    const calendars = await this.calendarRepository.findByDepartment();
    const items = calendars.map(mapCalendarResult);
    const filtered = items.filter(
      (item) =>
        (!filters.search ||
          item.termName
            .toLocaleLowerCase('tr-TR')
            .includes(filters.search.toLocaleLowerCase('tr-TR'))) &&
        (!filters.year || item.termName.startsWith(filters.year)),
    );
    return filtered.sort((a, b) => {
      const result = a.internshipEnd.localeCompare(b.internshipEnd);
      return filters.sortDir === 'asc' ? result : -result;
    });
  }

  async executePaginated(
    options: {
      search?: string;
      year?: string;
      sortDir?: string;
      page?: string;
      pageSize?: string;
    } = {},
  ): Promise<PaginatedResult<CalendarListItem>> {
    if (this.calendarRepository.findPage) {
      const { page, pageSize, skip, take } = parsePaginationParams(
        options.page,
        options.pageSize,
      );
      const result = await this.calendarRepository.findPage({
        search: options.search,
        year: options.year,
        sortDir: options.sortDir,
        skip,
        take,
      });
      return {
        items: result.items.map(mapCalendarResult),
        total: result.total,
        page,
        pageSize,
      };
    }

    return paginate(
      await this.execute({
        search: options.search,
        year: options.year,
        sortDir: options.sortDir,
      }),
      options.page,
      options.pageSize,
    );
  }
}
