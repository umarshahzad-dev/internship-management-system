import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { TypeOrmStudentInternshipWithdrawalRepository } from './typeorm-student-internship-withdrawal.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const transactionManager = {
    save: vi.fn().mockImplementation(async (_type, value) => value),
    create: vi.fn().mockImplementation((_type, value) => value),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(transactionManager)),
  };
  const repository = new TypeOrmStudentInternshipWithdrawalRepository(
    dataSource as never,
    internships as never,
  );
  return { repository, internships, dataSource, transactionManager };
}

describe('TypeOrmStudentInternshipWithdrawalRepository', () => {
  it('loads an internship by id without adding relations', async () => {
    const { repository, internships } = createAdapter();
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('saves the cancellation and status history in the existing order inside one transaction', async () => {
    const { repository, dataSource, transactionManager } = createAdapter();
    const internship = {
      id: 'internship-1',
      studentId: 'student-1',
      status: InternshipStatus.DRAFT,
      locked: false,
    };
    const history = {
      internshipId: 'internship-1',
      fromStatus: InternshipStatus.DRAFT,
      toStatus: InternshipStatus.CANCELLED,
      reason: 'Başvuru öğrenci tarafından geri çekildi.',
      changedBy: 'student-1',
      changedAt: new Date('2026-11-11T10:00:00.000Z'),
    };

    await repository.saveWithdrawal(internship, history);

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(internship).toMatchObject({ status: InternshipStatus.CANCELLED, locked: true });
    expect(transactionManager.save).toHaveBeenNthCalledWith(1, InternshipEntity, internship);
    expect(transactionManager.create).toHaveBeenCalledWith(
      InternshipStatusHistoryEntity,
      expect.objectContaining({ ...history, id: expect.stringMatching(/^[0-9a-f-]{36}$/i) }),
    );
    expect(transactionManager.save).toHaveBeenNthCalledWith(
      2,
      InternshipStatusHistoryEntity,
      expect.objectContaining({ ...history, id: expect.stringMatching(/^[0-9a-f-]{36}$/i) }),
    );
  });
});
