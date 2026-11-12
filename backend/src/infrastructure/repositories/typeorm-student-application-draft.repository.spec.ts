import { describe, expect, it, vi } from 'vitest';
import { In, IsNull } from 'typeorm';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { ACTIVE_STATUSES } from '../../modules/student/student-active-statuses';
import { TypeOrmStudentApplicationDraftRepository } from './typeorm-student-application-draft.repository';

function createAdapter() {
  const internships = {
    findOne: vi.fn(), create: vi.fn(), save: vi.fn(),
  };
  const users = { findOne: vi.fn() };
  const companies = { findOne: vi.fn(), create: vi.fn(), save: vi.fn() };
  const holidays = { find: vi.fn() };
  const queryBuilder = {
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getCount: vi.fn(),
  };
  const dailyLogs = { createQueryBuilder: vi.fn().mockReturnValue(queryBuilder) };
  const departments = { findOne: vi.fn() };
  const repository = new TypeOrmStudentApplicationDraftRepository(
    internships as never,
    users as never,
    companies as never,
    holidays as never,
    dailyLogs as never,
    departments as never,
  );
  return { repository, internships, users, companies, holidays, dailyLogs, queryBuilder, departments };
}

describe('TypeOrmStudentApplicationDraftRepository', () => {
  it('queries active applications with the existing status set', async () => {
    const { repository, internships } = createAdapter();
    const active = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(active);

    await expect(repository.findActiveInternship('student-1', ACTIVE_STATUSES)).resolves.toBe(active);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { studentId: 'student-1', status: In([...ACTIVE_STATUSES]) },
    });
  });

  it('loads student and internship by id without extra relations', async () => {
    const { repository, users, internships } = createAdapter();
    const student = { id: 'student-1' };
    const internship = { id: 'internship-1' };
    users.findOne.mockResolvedValue(student);
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findStudent('student-1')).resolves.toBe(student);
    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    expect(users.findOne).toHaveBeenCalledWith({ where: { id: 'student-1' } });
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('looks up, creates, and saves companies through the same entity repository', async () => {
    const { repository, companies } = createAdapter();
    const company = { id: 'company-1' };
    companies.findOne.mockResolvedValue(company);
    companies.create.mockReturnValue(company);
    companies.save.mockResolvedValue(company);

    await expect(repository.findCompanyByTaxNumber('tax-1')).resolves.toBe(company);
    expect(companies.findOne).toHaveBeenCalledWith({ where: { taxNumber: 'tax-1' } });
    expect(repository.createCompany({} as never)).toBe(company);
    expect(companies.create).toHaveBeenCalledWith({});
    await expect(repository.saveCompany(company)).resolves.toBe(company);
    expect(companies.save).toHaveBeenCalledWith(company);
  });

  it('reads department and global holidays without adding ordering', async () => {
    const { repository, holidays } = createAdapter();

    await repository.findHolidays('department-1');
    expect(holidays.find).toHaveBeenCalledWith({
      where: [{ departmentId: 'department-1' }, { departmentId: IsNull() }],
    });
  });

  it('loads department limits by id', async () => {
    const { repository, departments } = createAdapter();
    const department = { minInternshipDays: 15, maxInternshipDays: 45 };
    departments.findOne.mockResolvedValue(department);

    await expect(repository.findDepartmentRules('department-1')).resolves.toBe(department);
    expect(departments.findOne).toHaveBeenCalledWith({ where: { id: 'department-1' } });
  });

  it('uses the existing query-builder expression for daily logs outside the date range', async () => {
    const { repository, dailyLogs, queryBuilder } = createAdapter();
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date('2026-03-31T00:00:00.000Z');
    queryBuilder.getCount.mockResolvedValue(2);

    await expect(repository.countDailyLogsOutsideDateRange('internship-1', start, end)).resolves.toBe(2);
    expect(dailyLogs.createQueryBuilder).toHaveBeenCalledWith('log');
    expect(queryBuilder.where).toHaveBeenCalledWith('log.internshipId = :internshipId', {
      internshipId: 'internship-1',
    });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      '(log.logDate < :start OR log.logDate > :end)',
      { start, end },
    );
  });

  it('creates and saves internship entities without remapping', async () => {
    const { repository, internships } = createAdapter();
    const internship = { id: 'internship-1', status: InternshipStatus.DRAFT };
    internships.create.mockReturnValue(internship);
    internships.save.mockResolvedValue(internship);

    expect(repository.createInternship({} as never)).toBe(internship);
    expect(internships.create).toHaveBeenCalledWith({});
    await expect(repository.saveInternship(internship as never)).resolves.toBe(internship);
    expect(internships.save).toHaveBeenCalledWith(internship);
  });
});
