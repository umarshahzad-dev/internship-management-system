import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  IStudentCalendarRepository,
  StudentCalendarHoliday,
  StudentCalendarTerm,
} from '../../application/ports/student-calendar-repository.port';
import { AcademicCalendarEntity } from '../database/entities/academic-calendar.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmStudentCalendarRepository implements IStudentCalendarRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(AcademicCalendarEntity)
    private readonly terms: Repository<AcademicCalendarEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidays: Repository<HolidayEntity>,
  ) {}

  async findStudentDepartmentId(studentId: string): Promise<string | null> {
    const student = await this.users.findOne({ where: { id: studentId } });
    return student?.departmentId ?? null;
  }

  findTerms(): Promise<StudentCalendarTerm[]> {
    return this.terms.find({ order: { applicationStart: 'ASC' } });
  }

  findHolidays(departmentId: string | null): Promise<StudentCalendarHoliday[]> {
    return this.holidays.find({
      where: departmentId
        ? [{ departmentId }, { departmentId: IsNull() }]
        : [{ departmentId: IsNull() }],
      order: { holidayDate: 'ASC' },
    });
  }
}
