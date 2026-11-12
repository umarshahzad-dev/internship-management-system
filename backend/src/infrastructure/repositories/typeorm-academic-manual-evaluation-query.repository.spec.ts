import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicManualEvaluationQueryRepository } from './typeorm-academic-manual-evaluation-query.repository';

describe('TypeOrmAcademicManualEvaluationQueryRepository', () => {
  it('loads the internship with its company relation by id', async () => {
    const internships = { findOne: vi.fn() };
    const repository = new TypeOrmAcademicManualEvaluationQueryRepository(internships as never);
    const internship = { id: 'internship-1', departmentId: 'department-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternshipWithCompany('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { company: true },
    });
  });
});
