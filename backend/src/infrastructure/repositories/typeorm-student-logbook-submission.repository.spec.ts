import { describe, expect, it, vi } from 'vitest';
import { IsNull } from 'typeorm';
import { TypeOrmStudentLogbookSubmissionRepository } from './typeorm-student-logbook-submission.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const holidays = { find: vi.fn() };
  const dailyLogs = { find: vi.fn() };
  const repository = new TypeOrmStudentLogbookSubmissionRepository(
    internships as never,
    holidays as never,
    dailyLogs as never,
  );
  return { repository, internships, holidays, dailyLogs };
}

describe('TypeOrmStudentLogbookSubmissionRepository', () => {
  it('loads the internship by id without relations', async () => {
    const { repository, internships } = createAdapter();
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('reads department/global holidays without imposing an order', async () => {
    const { repository, holidays } = createAdapter();

    await repository.findHolidays('department-1');
    expect(holidays.find).toHaveBeenCalledWith({
      where: [{ departmentId: 'department-1' }, { departmentId: IsNull() }],
    });
    await repository.findHolidays(null);
    expect(holidays.find).toHaveBeenLastCalledWith({ where: [{ departmentId: IsNull() }] });
  });

  it('loads all daily logs for the internship without imposing an order', async () => {
    const { repository, dailyLogs } = createAdapter();
    const logs = [{ logDate: new Date('2026-03-02T00:00:00.000Z') }];
    dailyLogs.find.mockResolvedValue(logs);

    await expect(repository.findDailyLogs('internship-1')).resolves.toBe(logs);
    expect(dailyLogs.find).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
  });
});
