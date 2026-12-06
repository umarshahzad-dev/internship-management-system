import { randomUUID } from 'crypto';
import { AcademicCalendar } from '../../../domain/entities/academic-calendar.entity';
import { IAcademicCalendarRepository } from '../../ports/academic-calendar.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { mapCalendarResult } from '../../mappers/calendar-result.mapper';

export interface CreateCalendarInput {
  termName: string;
  applicationStart: Date;
  applicationEnd: Date;
  internshipStart: Date;
  internshipEnd: Date;
}

export interface CreateCalendarResult {
  id: string;
  termName: string;
  applicationStart: string;
  applicationEnd: string;
  internshipStart: string;
  internshipEnd: string;
}

export class CreateCalendarUseCase {
  constructor(
    private readonly calendarRepository: IAcademicCalendarRepository,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(input: CreateCalendarInput): Promise<CreateCalendarResult> {
    const now = this.dateProvider.now();
    const calendar = new AcademicCalendar(
      randomUUID(),
      input.termName,
      input.applicationStart,
      input.applicationEnd,
      input.internshipStart,
      input.internshipEnd,
      now,
      now,
    );

    const saved = await this.calendarRepository.create(calendar);
    return mapCalendarResult(saved);
  }
}
