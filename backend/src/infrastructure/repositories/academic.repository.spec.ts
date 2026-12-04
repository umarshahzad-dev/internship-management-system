import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { AcademicRepository } from './academic.repository';

describe('AcademicRepository.findArchive', () => {
  it('excludes commission-rejected applications (academic_finalized_at IS NULL) from FAIL and ALL archive queries', async () => {
    const qb = {
      innerJoinAndSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    };
    const internshipRepo = { createQueryBuilder: vi.fn().mockReturnValue(qb) };
    const repo = new AcademicRepository(
      internshipRepo as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await repo.findArchive('dept-1', { result: 'FAIL', page: 1, limit: 20 });
    expect(qb.andWhere).toHaveBeenCalledWith('i.status = :status', {
      status: InternshipStatus.REJECTED,
    });
    expect(qb.andWhere).toHaveBeenCalledWith('i.academic_finalized_at IS NOT NULL');

    qb.andWhere.mockClear();
    await repo.findArchive('dept-1', { page: 1, limit: 20 });
    expect(qb.andWhere).toHaveBeenCalledWith(
      '(i.status = :completedStatus OR (i.status = :rejectedStatus AND i.academic_finalized_at IS NOT NULL))',
      {
        completedStatus: InternshipStatus.COMPLETED,
        rejectedStatus: InternshipStatus.REJECTED,
      },
    );
  });
});
