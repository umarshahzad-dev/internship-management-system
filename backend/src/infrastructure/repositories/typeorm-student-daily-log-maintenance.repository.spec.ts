import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentDailyLogMaintenanceRepository } from './typeorm-student-daily-log-maintenance.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const dailyLogs = {
    findOne: vi.fn(), create: vi.fn(), save: vi.fn(), delete: vi.fn(),
  };
  const repository = new TypeOrmStudentDailyLogMaintenanceRepository(
    internships as never,
    dailyLogs as never,
  );
  return { repository, internships, dailyLogs };
}

describe('TypeOrmStudentDailyLogMaintenanceRepository', () => {
  it('loads an internship by id without relations', async () => {
    const { repository, internships } = createAdapter();
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('checks duplicate logs with the internship id and normalized date', async () => {
    const { repository, dailyLogs } = createAdapter();
    const logDate = new Date('2026-03-02T00:00:00.000Z');
    const existing = { id: 'log-1' };
    dailyLogs.findOne.mockResolvedValue(existing);

    await expect(repository.findByInternshipAndDate('internship-1', logDate)).resolves.toBe(existing);
    expect(dailyLogs.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', logDate },
    });
  });

  it('creates and saves the supplied entity without remapping its fields', async () => {
    const { repository, dailyLogs } = createAdapter();
    const log = { internshipId: 'internship-1', attachmentStorageKey: 'daily-logs/a.pdf' };
    dailyLogs.create.mockReturnValue(log);
    dailyLogs.save.mockResolvedValue(log);

    expect(repository.create({} as never)).toBe(log);
    expect(dailyLogs.create).toHaveBeenCalledWith({});
    await expect(repository.save(log as never)).resolves.toBe(log);
    expect(dailyLogs.save).toHaveBeenCalledWith(log);
  });

  it('loads a log with its internship for owner and state checks', async () => {
    const { repository, dailyLogs } = createAdapter();
    const log = { id: 'log-1', internship: { studentId: 'student-1' } };
    dailyLogs.findOne.mockResolvedValue(log);

    await expect(repository.findByIdWithInternship('log-1')).resolves.toBe(log);
    expect(dailyLogs.findOne).toHaveBeenCalledWith({
      where: { id: 'log-1' }, relations: { internship: true },
    });
  });

  it('deletes using the same id-only criteria', async () => {
    const { repository, dailyLogs } = createAdapter();
    dailyLogs.delete.mockResolvedValue({ affected: 1 });

    await expect(repository.deleteById('log-1')).resolves.toBeUndefined();
    expect(dailyLogs.delete).toHaveBeenCalledWith({ id: 'log-1' });
  });
});
