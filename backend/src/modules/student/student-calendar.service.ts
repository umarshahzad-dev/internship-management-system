import { Injectable } from '@nestjs/common';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IStudentCalendarRepository } from '../../application/ports/student-calendar-repository.port';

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
      terms: terms.map((term) => ({
        id: term.id,
        termName: term.termName,
        applicationStart: new Date(term.applicationStart).toISOString().slice(0, 10),
        applicationEnd: new Date(term.applicationEnd).toISOString().slice(0, 10),
        internshipStart: new Date(term.internshipStart).toISOString().slice(0, 10),
        internshipEnd: new Date(term.internshipEnd).toISOString().slice(0, 10),
      })),
      holidays: holidays.map((holiday) => ({
        id: holiday.id,
        name: holiday.name,
        date: new Date(holiday.holidayDate).toISOString().slice(0, 10),
      })),
      activeWindow: activeWindow
        ? {
            id: activeWindow.id,
            termName: activeWindow.termName,
            applicationStart: new Date(activeWindow.applicationStart).toISOString().slice(0, 10),
            applicationEnd: new Date(activeWindow.applicationEnd).toISOString().slice(0, 10),
            internshipStart: new Date(activeWindow.internshipStart).toISOString().slice(0, 10),
            internshipEnd: new Date(activeWindow.internshipEnd).toISOString().slice(0, 10),
          }
        : null,
    };
  }
}
