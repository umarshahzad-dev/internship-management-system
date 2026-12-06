import { Injectable } from '@nestjs/common';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IStudentCalendarRepository } from '../../application/ports/student-calendar-repository.port';
import {
  mapStudentCalendarHoliday,
  mapStudentCalendarTerm,
} from './student-calendar.mapper';

@Injectable()
export class StudentCalendarService {
  constructor(
    private readonly calendarRepository: IStudentCalendarRepository,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getCalendar(studentId: string) {
    const departmentId = await this.calendarRepository.findStudentDepartmentId(studentId);
    const terms = await this.calendarRepository.findTerms();
    const holidays = await this.calendarRepository.findHolidays(departmentId);

    const now = this.dateProvider.now();
    const activeWindow = terms.find((term) => {
      const start = new Date(term.applicationStart);
      const end = new Date(term.applicationEnd);
      return now >= start && now <= end;
    });

    return {
      terms: terms.map(mapStudentCalendarTerm),
      holidays: holidays.map(mapStudentCalendarHoliday),
      activeWindow: activeWindow ? mapStudentCalendarTerm(activeWindow) : null,
    };
  }
}
