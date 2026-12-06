import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentLogbookQueryRepository } from './typeorm-student-logbook-query.repository';

describe('TypeOrmStudentLogbookQueryRepository', () => {
  it('loads the internship by id without relations', async () => {
    const internship = { id: 'internship-1' };
    const internships = { findOne: vi.fn().mockResolvedValue(internship) };
    const repository = new TypeOrmStudentLogbookQueryRepository(
      internships as never, {} as never, {} as never,
    );

    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('includes department and global holidays without adding an order', async () => {
    const holidays = { find: vi.fn().mockResolvedValue([]) };
    const repository = new TypeOrmStudentLogbookQueryRepository({} as never, holidays as never, {} as never);

    await repository.findHolidays('department-1');
    const scopedQuery = holidays.find.mock.calls[0][0];
    expect(scopedQuery.where[0]).toEqual({ departmentId: 'department-1' });
    expect(scopedQuery.where[1].departmentId).toBeDefined();
    expect(scopedQuery.order).toBeUndefined();

    await repository.findHolidays(null);
    const globalQuery = holidays.find.mock.calls[1][0];
    expect(globalQuery.where).toHaveLength(1);
    expect(globalQuery.where[0].departmentId).toBeDefined();
  });

  it('loads logs in ascending log date order', async () => {
    const logs = [{ id: 'log-1' }];
    const dailyLogs = { find: vi.fn().mockResolvedValue(logs) };
    const repository = new TypeOrmStudentLogbookQueryRepository({} as never, {} as never, dailyLogs as never);

    await expect(repository.findDailyLogs('internship-1')).resolves.toBe(logs);
    expect(dailyLogs.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' }, order: { logDate: 'ASC' },
    });
  });
});
