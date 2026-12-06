import { Holiday } from '../../domain/entities/holiday.entity';

export interface HolidayPageParams {
  departmentId?: string;
  search?: string;
  year?: string;
  sortDir?: string;
  skip: number;
  take: number;
}

export abstract class IHolidayRepository {
  abstract findById(id: string): Promise<Holiday | null>;
  abstract findAll(): Promise<Holiday[]>;
  abstract findByDepartment(departmentId: string): Promise<Holiday[]>;
  abstract create(holiday: Holiday): Promise<Holiday>;
  abstract update(holiday: Holiday): Promise<Holiday>;
  abstract delete(id: string): Promise<void>;
  abstract findBetweenDates(
    start: Date,
    end: Date,
    departmentId: string,
  ): Promise<Holiday[]>;
  findPage?(
    params: HolidayPageParams,
  ): Promise<{ items: Holiday[]; total: number }>;
}
