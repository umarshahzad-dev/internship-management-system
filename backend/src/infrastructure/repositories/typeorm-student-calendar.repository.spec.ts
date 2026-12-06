import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentCalendarRepository } from './typeorm-student-calendar.repository';

describe('TypeOrmStudentCalendarRepository', () => {
  it('reads the student department using the existing user lookup', async () => {
    const users = { findOne: vi.fn().mockResolvedValue({ departmentId: 'department-1' }) };
    const terms = { find: vi.fn() };
    const holidays = { find: vi.fn() };
    const repository = new TypeOrmStudentCalendarRepository(users as never, terms as never, holidays as never);

    await expect(repository.findStudentDepartmentId('student-1')).resolves.toBe('department-1');
    expect(users.findOne).toHaveBeenCalledWith({ where: { id: 'student-1' } });
  });

  it('returns null when the student is absent', async () => {
    const users = { findOne: vi.fn().mockResolvedValue(null) };
    const terms = { find: vi.fn() };
    const holidays = { find: vi.fn() };
    const repository = new TypeOrmStudentCalendarRepository(users as never, terms as never, holidays as never);

    await expect(repository.findStudentDepartmentId('missing')).resolves.toBeNull();
  });

  it('orders terms by application start', async () => {
    const results = [{ id: 'term-1' }];
    const terms = { find: vi.fn().mockResolvedValue(results) };
    const repository = new TypeOrmStudentCalendarRepository({} as never, terms as never, {} as never);

    await expect(repository.findTerms()).resolves.toBe(results);
    expect(terms.find).toHaveBeenCalledWith({ order: { applicationStart: 'ASC' } });
  });

  it('loads department holidays and global holidays in date order', async () => {
    const results = [{ id: 'holiday-1' }];
    const holidays = { find: vi.fn().mockResolvedValue(results) };
    const repository = new TypeOrmStudentCalendarRepository({} as never, {} as never, holidays as never);

    await expect(repository.findHolidays('department-1')).resolves.toBe(results);
    const departmentQuery = holidays.find.mock.calls[0][0];
    expect(departmentQuery.where[0]).toEqual({ departmentId: 'department-1' });
    expect(departmentQuery.where[1].departmentId).toBeDefined();
    expect(departmentQuery.order).toEqual({ holidayDate: 'ASC' });

    await repository.findHolidays(null);
    const globalQuery = holidays.find.mock.calls[1][0];
    expect(globalQuery.where).toHaveLength(1);
    expect(globalQuery.where[0].departmentId).toBeDefined();
  });
});
