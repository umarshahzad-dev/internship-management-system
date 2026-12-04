import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AcademicCalendar } from '../../domain/entities/academic-calendar.entity';
import {
  CalendarPageParams,
  IAcademicCalendarRepository,
} from '../../application/ports/academic-calendar.repository.port';
import { AcademicCalendarEntity } from '../database/entities/academic-calendar.entity';
import { AcademicCalendarMapper } from '../mappers/academic-calendar.mapper';

@Injectable()
export class AcademicCalendarRepository extends IAcademicCalendarRepository {
  constructor(
    @InjectRepository(AcademicCalendarEntity)
    private readonly calendarRepository: Repository<AcademicCalendarEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<AcademicCalendar | null> {
    const entity = await this.calendarRepository.findOne({ where: { id } });
    return entity ? AcademicCalendarMapper.toDomain(entity) : null;
  }

  async findByDepartment(): Promise<AcademicCalendar[]> {
    const entities = await this.calendarRepository.find({
      order: { internshipStart: 'ASC', id: 'ASC' },
    });
    return entities.map(AcademicCalendarMapper.toDomain);
  }

  async findPage(
    params: CalendarPageParams,
  ): Promise<{ items: AcademicCalendar[]; total: number }> {
    const qb = this.calendarRepository.createQueryBuilder('calendar');
    const rawSearch = params.search?.trim();
    if (rawSearch) {
      const searchLower = `%${rawSearch.toLowerCase()}%`;
      const searchTr = `%${rawSearch.toLocaleLowerCase('tr-TR')}%`;
      qb.andWhere(
        '(LOWER(calendar.term_name) LIKE :searchLower OR LOWER(calendar.term_name) LIKE :searchTr OR calendar.term_name ILIKE :searchRaw)',
        {
          searchLower,
          searchTr,
          searchRaw: `%${rawSearch}%`,
        },
      );
    }
    const rawYear = params.year?.trim();
    if (rawYear) {
      qb.andWhere('calendar.term_name LIKE :yearPrefix', {
        yearPrefix: `${rawYear}%`,
      });
    }

    const orderDirection = params.sortDir === 'asc' ? 'ASC' : 'DESC';
    qb.orderBy('calendar.internship_end', orderDirection)
      .addOrderBy('calendar.id', 'ASC')
      .skip(params.skip)
      .take(params.take);

    const [entities, total] = await qb.getManyAndCount();
    return {
      items: entities.map(AcademicCalendarMapper.toDomain),
      total,
    };
  }

  async findNextTerm(now: Date): Promise<AcademicCalendar | null> {
    const entity = await this.calendarRepository
      .createQueryBuilder('calendar')
      .where('calendar.internship_start > :now', { now })
      .orderBy('calendar.internship_start', 'ASC')
      .addOrderBy('calendar.id', 'ASC')
      .getOne();
    return entity ? AcademicCalendarMapper.toDomain(entity) : null;
  }

  async create(calendar: AcademicCalendar): Promise<AcademicCalendar> {
    const entity = AcademicCalendarMapper.toPersistence(calendar);
    const saved = await this.calendarRepository.save(entity);
    return AcademicCalendarMapper.toDomain(saved);
  }

  async update(calendar: AcademicCalendar): Promise<AcademicCalendar> {
    const entity = AcademicCalendarMapper.toPersistence(calendar);
    await this.calendarRepository.update({ id: calendar.id }, entity);
    const updated = await this.calendarRepository.findOne({
      where: { id: calendar.id },
    });
    return updated ? AcademicCalendarMapper.toDomain(updated) : calendar;
  }

  async delete(id: string): Promise<void> {
    await this.calendarRepository.delete({ id });
  }
}
