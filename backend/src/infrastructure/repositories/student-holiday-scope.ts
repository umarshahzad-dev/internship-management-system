import { IsNull } from 'typeorm';

export function getHolidayWhere(departmentId?: string | null) {
  return departmentId
    ? [{ departmentId }, { departmentId: IsNull() }]
    : [{ departmentId: IsNull() }];
}
