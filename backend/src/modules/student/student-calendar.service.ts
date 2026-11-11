import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { AcademicCalendarEntity } from '../../infrastructure/database/entities/academic-calendar.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';

@Injectable()
export class StudentCalendarService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(AcademicCalendarEntity)
    private readonly calendarRepository: Repository<AcademicCalendarEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidayRepository: Repository<HolidayEntity>,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getCalendar(studentId: string) {
    const student = await this.userRepository.findOne({ where: { id: studentId } });
    const terms = await this.calendarRepository.find({
      order: { applicationStart: 'ASC' },
    });
    const holidays = await this.holidayRepository.find({
      where: student?.departmentId
        ? [
            { departmentId: student.departmentId },
            { departmentId: IsNull() },
          ]
        : [{ departmentId: IsNull() }],
      order: { holidayDate: 'ASC' },
    });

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
