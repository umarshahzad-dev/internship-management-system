import { FindOperator } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { getHolidayWhere } from './student-holiday-scope';

describe('getHolidayWhere', () => {
  it('includes department and global holidays for a department', () => {
    const where = getHolidayWhere('department-1');

    expect(where).toHaveLength(2);
    expect(where[0]).toEqual({ departmentId: 'department-1' });
    expect(where[1].departmentId).toBeInstanceOf(FindOperator);
    expect((where[1].departmentId as FindOperator<unknown>).type).toBe('isNull');
  });

  it.each([undefined, null])('includes only global holidays for %s department', (departmentId) => {
    const where = getHolidayWhere(departmentId);

    expect(where).toHaveLength(1);
    expect(where[0].departmentId).toBeInstanceOf(FindOperator);
    expect((where[0].departmentId as FindOperator<unknown>).type).toBe('isNull');
  });
});
