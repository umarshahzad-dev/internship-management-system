import { IAcademicCalendarRepository } from '../../ports/academic-calendar.repository.port';
import { mapCalendarResult } from '../../mappers/calendar-result.mapper';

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

  async execute(filters: { search?: string; year?: string; sortDir?: string } = {}): Promise<CalendarListItem[]> {
    const calendars = await this.calendarRepository.findByDepartment();
    const items = calendars.map(mapCalendarResult);
    const filtered = items.filter((item) => (!filters.search || item.termName.toLocaleLowerCase('tr-TR').includes(filters.search.toLocaleLowerCase('tr-TR'))) && (!filters.year || item.termName.startsWith(filters.year)));
    return filtered.sort((a, b) => { const result = a.internshipEnd.localeCompare(b.internshipEnd); return filters.sortDir === 'asc' ? result : -result });
  }
}
