import { Injectable } from '@nestjs/common';
import { DomainException } from '../../common/exceptions/domain.exception';

export interface WorkingDaysResult {
  workingDaysCount: number;
  workingDays: Date[];
  weekendDaysCount: number;
  holidaysCount: number;
}

@Injectable()
export class WorkingDaysCalculator {
  /**
   * Calculates strictly Monday through Friday working days between startDate and endDate (inclusive).
   * Excludes Saturdays and Sundays.
   * Excludes any holiday dates provided.
   */
  calculate(
    startDate: Date,
    endDate: Date,
    holidays: Date[] = [],
  ): WorkingDaysResult {
    const start = new Date(startDate);
    start.setUTCHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setUTCHours(0, 0, 0, 0);

    if (start > end) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Başlangıç tarihi bitiş tarihinden sonra olamaz',
        400,
      );
    }

    const holidaySet = new Set<string>(
      holidays.map((h) => {
        const d = new Date(h);
        return d.toISOString().slice(0, 10);
      }),
    );

    const workingDays: Date[] = [];
    let weekendDaysCount = 0;
    let holidaysCount = 0;

    const current = new Date(start);
    while (current <= end) {
      const dayOfWeek = current.getUTCDay(); // 0 = Sunday, 6 = Saturday
      const dateStr = current.toISOString().slice(0, 10);

      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendDaysCount++;
      } else if (holidaySet.has(dateStr)) {
        holidaysCount++;
      } else {
        workingDays.push(new Date(current));
      }

      // Move to next day (UTC)
      current.setUTCDate(current.getUTCDate() + 1);
    }

    return {
      workingDaysCount: workingDays.length,
      workingDays,
      weekendDaysCount,
      holidaysCount,
    };
  }

  /**
   * Validates minimum and maximum faculty/department working days requirement.
   */
  validateWorkingDays(workingDaysCount: number, minRequired = 20, maxRequired?: number): void {
    if (workingDaysCount < minRequired) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `Staj süresi en az ${minRequired} iş günü olmalıdır. Hesaplanan iş günü: ${workingDaysCount}.`,
        400,
      );
    }
    if (maxRequired && workingDaysCount > maxRequired) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `Staj süresi en fazla ${maxRequired} iş günü olmalıdır. Hesaplanan iş günü: ${workingDaysCount}.`,
        400,
      );
    }
  }

  /**
   * Validates minimum faculty working days requirement (standard is 40).
   */
  validateMinimumWorkingDays(workingDaysCount: number, minRequired = 40): void {
    this.validateWorkingDays(workingDaysCount, minRequired);
  }
}
